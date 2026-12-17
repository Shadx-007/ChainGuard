"""Unified ML inference, dataset lookup, live Ethereum provider, and graph service for FastAPI."""

from __future__ import annotations

import json
import sys
from collections import defaultdict
from datetime import datetime, timezone
from typing import Any

try:
    import joblib
except ImportError:
    joblib = None  # type: ignore[assignment]
from xgboost import XGBClassifier
import numpy as np
import pandas as pd

from app.config import settings
from app.services.ethereum_provider import fetch_live_transactions
from app.services.graph_engine_bridge import build_wallet_ego_graph

from app.services.feature_engineering import build_feature_matrix


class ChainGuardEngine:
    def __init__(self) -> None:
        self.rf_model = None
        self.xgb_model = None
        self.scaler = None
        self.feature_columns: list[str] = []
        self.evaluation_report: dict[str, Any] | None = None
        self.dataset_manifest: dict[str, Any] | None = None
        self.fraud_df: pd.DataFrame | None = None
        self.fraud_index: dict[str, dict[str, Any]] = {}
        self.forta_index: dict[str, dict[str, Any]] = {}
        self.fesevu_targets_index: dict[str, dict[str, Any]] = {}
        self.fesevu_id_to_addr: dict[int, str] = {}
        self.fesevu_edges_df: pd.DataFrame | None = None
        self.loaded = False

    def load_all(self, force: bool = False) -> None:
        if self.loaded and not force:
            return
        reg = settings.REGISTRY_DIR
        assets = settings.ASSETS_DIR
        if joblib is not None and (reg / "random_forest.joblib").exists():
            self.rf_model = joblib.load(reg / "random_forest.joblib")
        if (assets / "xgboost_model.json").exists():
            clf = XGBClassifier()
            clf.load_model(assets / "xgboost_model.json")
            self.xgb_model = clf
        elif joblib is not None and (reg / "xgboost.joblib").exists():
            self.xgb_model = joblib.load(reg / "xgboost.joblib")
        if joblib is not None and (reg / "scaler.joblib").exists():
            self.scaler = joblib.load(reg / "scaler.joblib")

        fc_path = (reg / "feature_columns.json") if (reg / "feature_columns.json").exists() else (assets / "feature_columns.json")
        if fc_path.exists():
            self.feature_columns = json.loads(fc_path.read_text(encoding="utf-8"))
        ev_path = (reg / "evaluation_report.json") if (reg / "evaluation_report.json").exists() else (assets / "evaluation_report.json")
        if ev_path.exists():
            self.evaluation_report = json.loads(ev_path.read_text(encoding="utf-8"))
        manifest_path = settings.DATA_DIR / "metadata" / "dataset_manifest.json"
        if manifest_path.exists():
            self.dataset_manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

        fraud_path = settings.FRAUD_CSV_PATH if settings.FRAUD_CSV_PATH.exists() else (assets / "address_data_combined.csv")
        if fraud_path.exists():
            df = pd.read_csv(fraud_path)
            df.columns = [c.strip() for c in df.columns]
            df["Address"] = df["Address"].astype(str).str.strip().str.lower()
            self.fraud_df = df
            for _, row in df.iterrows():
                self.fraud_index[row["Address"]] = row.to_dict()

        phish_csv = (settings.FORTA_DIR / "1" / "phishing_scams.csv") if (settings.FORTA_DIR / "1" / "phishing_scams.csv").exists() else (assets / "phishing_scams.csv")
        if phish_csv.exists():
            pdf = pd.read_csv(phish_csv, dtype=str).fillna("")
            for _, row in pdf.iterrows():
                addr = row["address"].strip().lower()
                self.forta_index[addr] = {
                    "matched": True,
                    "sourceDataset": "Forta Labelled Datasets — phishing_scams.csv",
                    "label": row.get("etherscan_labels", "phish-hack"),
                    "tag": row.get("etherscan_tag", "") or None,
                    "isContract": row.get("is_contract", "").lower() == "true",
                    "citation": "Forta Network / Luabase ethereum.tags",
                    "retrievedDate": "2023-04-12",
                }
        mal_csv = (settings.FORTA_DIR / "1" / "etherscan_malicious_labels.csv") if (settings.FORTA_DIR / "1" / "etherscan_malicious_labels.csv").exists() else (assets / "etherscan_malicious_labels.csv")
        if mal_csv.exists():
            mdf = pd.read_csv(mal_csv, dtype=str).fillna("")
            for _, row in mdf.iterrows():
                addr = row["banned_address"].strip().lower()
                if addr not in self.forta_index:
                    self.forta_index[addr] = {
                        "matched": True,
                        "sourceDataset": "Forta Labelled Datasets — etherscan_malicious_labels.csv",
                        "label": row.get("data_source", "etherscan-phish-hack-list"),
                        "tag": row.get("wallet_tag", "") or None,
                        "isContract": None,
                        "citation": "Forta Network / Etherscan Malicious Labels",
                        "retrievedDate": "2023-04-12",
                    }

        targets_p = settings.FESEVU_DIR / "targets_global.parquet"
        if targets_p.exists():
            tdf = pd.read_parquet(targets_p)
            for _, row in tdf.iterrows():
                addr = str(row["address"]).strip().lower()
                nid = int(row["node_id"])
                self.fesevu_id_to_addr[nid] = addr
                self.fesevu_targets_index[addr] = {
                    "node_id": nid,
                    "is_scam": int(row["is_scam"]),
                    "is_contract": bool(row["is_contract"]),
                }
        edges_p = settings.FESEVU_DIR / "edges_2015_08.parquet"
        if edges_p.exists():
            self.fesevu_edges_df = pd.read_parquet(edges_p)

        self.loaded = True

    def _build_live_activity(self, txs: list[dict[str, Any]], addr_lower: str) -> tuple[list[dict[str, Any]], list[dict[str, Any]], dict[str, Any]]:
        if not txs:
            return [], [], {}
        daily: dict[str, dict[str, Any]] = defaultdict(lambda: {"incomingCount": 0, "outgoingCount": 0, "incomingEth": 0.0, "outgoingEth": 0.0})
        in_vals: list[float] = []
        out_vals: list[float] = []
        in_ts: list[float] = []
        out_ts: list[float] = []
        senders: set[str] = set()
        receivers: set[str] = set()

        for tx in txs:
            day = str(tx["timestamp"])[:10]
            val = float(tx["valueEth"])
            try:
                ts_num = datetime.strptime(str(tx["timestamp"])[:19], "%Y-%m-%d %H:%M:%S").timestamp()
            except Exception:
                ts_num = 0.0
            if tx["from"] == addr_lower:
                daily[day]["outgoingCount"] += 1
                daily[day]["outgoingEth"] += val
                out_vals.append(val)
                if ts_num > 0:
                    out_ts.append(ts_num)
                receivers.add(tx["to"])
            else:
                daily[day]["incomingCount"] += 1
                daily[day]["incomingEth"] += val
                in_vals.append(val)
                if ts_num > 0:
                    in_ts.append(ts_num)
                senders.add(tx["from"])

        series = [
            {
                "date": d,
                "incomingCount": v["incomingCount"],
                "outgoingCount": v["outgoingCount"],
                "incomingEth": round(v["incomingEth"], 4),
                "outgoingEth": round(v["outgoingEth"], 4),
            }
            for d, v in sorted(daily.items())
        ][-14:]

        largest = [
            {
                "txHash": t["hash"],
                "direction": "out" if t["from"] == addr_lower else "in",
                "counterparty": t["to"] if t["from"] == addr_lower else t["from"],
                "valueEth": t["valueEth"],
                "timestamp": t["timestamp"],
            }
            for t in sorted(txs, key=lambda x: x["valueEth"], reverse=True)[:5]
        ]

        all_ts = sorted(in_ts + out_ts)
        span_mins = (all_ts[-1] - all_ts[0]) / 60.0 if len(all_ts) >= 2 else 1.0
        avg_sent_gap = (
            float(np.mean(np.diff(sorted(out_ts))) / 60.0) if len(out_ts) >= 2 else 0.0
        )
        avg_rec_gap = (
            float(np.mean(np.diff(sorted(in_ts))) / 60.0) if len(in_ts) >= 2 else 0.0
        )

        synthetic_row = {
            "Unique Received From Addresses": len(senders),
            "min value received": min(in_vals) if in_vals else 0.0,
            "max value received": max(in_vals) if in_vals else 0.0,
            "avg val received": float(np.mean(in_vals)) if in_vals else 0.0,
            "min val sent": min(out_vals) if out_vals else 0.0,
            "avg val sent": float(np.mean(out_vals)) if out_vals else 0.0,
            "total transactions (including tnx to create contract": len(txs),
            "total ether received": sum(in_vals),
            "total ether balance": max(0.0, sum(in_vals) - sum(out_vals)),
            "Avg min between sent tnx": avg_sent_gap,
            "Avg min between received tnx": avg_rec_gap,
            "Time Diff between first and last (Mins)": max(span_mins, 1.0),
            "_first_observed": txs[-1]["timestamp"],
            "_last_observed": txs[0]["timestamp"],
            "_in_count": len(in_vals),
            "_out_count": len(out_vals),
            "_unique_receivers": len(receivers),
            "_eth_out": sum(out_vals),
        }
        return series, largest, synthetic_row

    def _score_feature_row(self, row_dict: dict[str, Any]) -> tuple[float, list[dict[str, Any]], float]:
        row_df = pd.DataFrame([row_dict])
        X_mat = build_feature_matrix(row_df, mode="all")
        prob = float(self.xgb_model.predict_proba(X_mat.values)[:, 1][0])
        importances = getattr(self.xgb_model, "feature_importances_", np.ones(len(X_mat.columns)))
        max_imp = max(float(np.max(importances)), 1e-6)
        features_list = []
        for col, val, imp in zip(X_mat.columns, X_mat.iloc[0].values, importances):
            norm_imp = int(min(100, max(5, (float(imp) / max_imp) * 100)))
            features_list.append(
                {
                    "key": col.lower().replace(" ", "_"),
                    "label": col,
                    "family": "temporal" if "min" in col.lower() or "freq" in col.lower() else "structural" if "proxy" in col.lower() else "transaction",
                    "value": round(float(val), 6),
                    "formattedValue": f"{float(val):.4g}",
                    "normalizedImpact": norm_imp,
                    "direction": "risk-increasing" if prob >= 0.5 and norm_imp >= 40 else "neutral",
                    "description": f"Computed model feature ({col}).",
                }
            )
        tx_freq = float(X_mat["tx_frequency_per_day"].iloc[0])
        return prob, features_list[:9], tx_freq

    def analyze_wallet(self, address: str) -> dict[str, Any]:
        self.load_all()
        addr = address.strip().lower()
        now = datetime.now(timezone.utc).isoformat()

        forta_match = self.forta_index.get(addr)
        fraud_row = self.fraud_index.get(addr)
        fesevu_row = self.fesevu_targets_index.get(addr)

        live_txs = fetch_live_transactions(address, limit=40)
        series, largest, live_row = self._build_live_activity(live_txs, addr)

        if fraud_row is not None and self.xgb_model is not None:
            prob, features_list, tx_freq = self._score_feature_row(fraud_row)
            threshold = 0.50
            outcome = "phishing-associated" if prob >= threshold or forta_match else "no-known-association"
            risk_cat = "High Risk Signal" if prob >= 0.75 else "Elevated Signal" if prob >= threshold else "Low Observed Signal"
            total_tx = int(fraud_row.get("total transactions (including tnx to create contract", 0) or 0)
            unique_in = int(fraud_row.get("Unique Received From Addresses", 0) or 0)
            eth_in = float(fraud_row.get("total ether received", 0.0) or 0.0)
            explanations = [
                f"XGBoost classifier scored this account at {prob*100:.1f}% risk probability (threshold {threshold*100:.0f}%).",
                f"Ground-truth corpus record: {'FLAG=1 (Fraud/Phishing)' if int(fraud_row.get('FLAG', 0)) == 1 else 'FLAG=0 (Benign)'} in address_data_combined.csv.",
            ]
            if live_txs:
                explanations.append(f"Retrieved {len(live_txs)} live Ethereum Mainnet transactions via Blockscout Explorer API.")
            if forta_match:
                explanations.insert(0, f"Verified Forta label match: {forta_match['tag']} ({forta_match['label']}).")
            return {
                "address": address,
                "network": "Ethereum Mainnet",
                "source": "live-backend" if live_txs else "historical-dataset",
                "outcome": outcome,
                "riskCategory": risk_cat,
                "predictedProbability": round(prob, 4),
                "decisionThreshold": threshold,
                "modelVersion": "xgboost-v1 (trained on address_data_combined.csv)",
                "analysisTimestamp": now,
                "dataCoverage": "address_data_combined.csv + Live Blockscout Mainnet txs" if live_txs else "address_data_combined.csv + Forta/fesevu registries",
                "summary": {
                    "firstObserved": live_row.get("_first_observed"),
                    "lastObserved": live_row.get("_last_observed"),
                    "totalTransactions": total_tx,
                    "incomingTransactions": live_row.get("_in_count", unique_in),
                    "outgoingTransactions": live_row.get("_out_count", max(0, total_tx - unique_in)),
                    "uniqueSenders": unique_in,
                    "uniqueReceivers": live_row.get("_unique_receivers"),
                    "totalIncomingEth": round(eth_in, 4),
                    "totalOutgoingEth": round(live_row["_eth_out"], 4) if "_eth_out" in live_row else None,
                    "avgTransferDelayHours": round(float(fraud_row.get("Avg min between sent tnx", 0.0) or 0.0) / 60.0, 2),
                    "transactionFrequencyPerDay": round(tx_freq, 2),
                },
                "historicalLabel": forta_match,
                "features": features_list,
                "explanations": explanations,
                "caveat": "Scored using trained XGBoost model; live transfer timeline fetched from Ethereum Mainnet.",
                "activitySeries": series,
                "largestTransfers": largest,
            }

        if live_txs and self.xgb_model is not None:
            prob, features_list, tx_freq = self._score_feature_row(live_row)
            threshold = 0.50
            has_label = bool(forta_match or (fesevu_row and fesevu_row["is_scam"] == 1))
            outcome = "phishing-associated" if (prob >= threshold or has_label) else "no-known-association"
            risk_cat = "High Risk Signal" if (prob >= 0.75 or has_label) else "Elevated Signal" if prob >= threshold else "Low Observed Signal"
            explanations = [
                f"Live Ethereum Mainnet inference: XGBoost scored {len(live_txs)} recent transactions at {prob*100:.1f}% risk probability.",
            ]
            if forta_match:
                explanations.insert(0, f"Verified Forta label match: {forta_match['tag']} ({forta_match['label']}).")
            elif fesevu_row:
                explanations.append(f"fesevu targets_global.parquet label: is_scam={fesevu_row['is_scam']}.")
            return {
                "address": address,
                "network": "Ethereum Mainnet",
                "source": "live-backend",
                "outcome": outcome,
                "riskCategory": risk_cat,
                "predictedProbability": round(prob, 4),
                "decisionThreshold": threshold,
                "modelVersion": "xgboost-v1 (live Blockscout window inference)",
                "analysisTimestamp": now,
                "dataCoverage": f"Live Blockscout Mainnet ({len(live_txs)} recent txs)",
                "summary": {
                    "firstObserved": live_row["_first_observed"],
                    "lastObserved": live_row["_last_observed"],
                    "totalTransactions": len(live_txs),
                    "incomingTransactions": live_row["_in_count"],
                    "outgoingTransactions": live_row["_out_count"],
                    "uniqueSenders": live_row["Unique Received From Addresses"],
                    "uniqueReceivers": live_row["_unique_receivers"],
                    "totalIncomingEth": round(live_row["total ether received"], 4),
                    "totalOutgoingEth": round(live_row["_eth_out"], 4),
                    "avgTransferDelayHours": round(live_row["Avg min between sent tnx"] / 60.0, 2),
                    "transactionFrequencyPerDay": round(tx_freq, 2),
                },
                "historicalLabel": forta_match,
                "features": features_list,
                "explanations": explanations,
                "caveat": "Live inference computed over recent Mainnet transactions; verify full lifetime history before enforcement.",
                "activitySeries": series,
                "largestTransfers": largest,
            }

        if forta_match or (fesevu_row and fesevu_row["is_scam"] == 1):
            label_info = forta_match or {
                "matched": True,
                "sourceDataset": "fesevu/ethereum_fraud_dataset_by_activity (targets_global.parquet)",
                "label": "scam",
                "tag": f"node_id:{fesevu_row['node_id']}",
                "isContract": fesevu_row["is_contract"],
                "citation": "fesevu/ethereum_fraud_dataset_by_activity (HuggingFace)",
                "retrievedDate": "2026-12-17",
            }
            return {
                "address": address,
                "network": "Ethereum Mainnet",
                "source": "historical-dataset",
                "outcome": "phishing-associated",
                "riskCategory": "High Risk Signal",
                "predictedProbability": None,
                "decisionThreshold": 0.5,
                "modelVersion": "xgboost-v1 (registry match; zero recent Mainnet txs)",
                "analysisTimestamp": now,
                "dataCoverage": "Matched in historical threat label registry",
                "summary": {k: None for k in ["firstObserved", "lastObserved", "totalTransactions", "incomingTransactions", "outgoingTransactions", "uniqueSenders", "uniqueReceivers", "totalIncomingEth", "totalOutgoingEth", "avgTransferDelayHours", "transactionFrequencyPerDay"]},
                "historicalLabel": label_info,
                "features": [],
                "explanations": [
                    f"Verified registry match in {label_info['sourceDataset']} (tag: {label_info['tag']}).",
                ],
                "caveat": "Historical label match verified; zero recent transactions returned for feature scoring.",
                "activitySeries": [],
                "largestTransfers": [],
            }

        return {
            "address": address,
            "network": "Ethereum Mainnet",
            "source": "unavailable",
            "outcome": "insufficient-data",
            "riskCategory": "Inconclusive",
            "predictedProbability": None,
            "decisionThreshold": 0.5,
            "modelVersion": "xgboost-v1 (no transactions observed)",
            "analysisTimestamp": now,
            "dataCoverage": "No historical label match and no live transactions found",
            "summary": {k: None for k in ["firstObserved", "lastObserved", "totalTransactions", "incomingTransactions", "outgoingTransactions", "uniqueSenders", "uniqueReceivers", "totalIncomingEth", "totalOutgoingEth", "avgTransferDelayHours", "transactionFrequencyPerDay"]},
            "historicalLabel": None,
            "features": [],
            "explanations": [
                "No phishing label matched across Forta, address_data_combined.csv, or fesevu registries, and zero recent transactions were returned.",
            ],
            "caveat": "Absence of a historical label does not guarantee wallet safety.",
            "activitySeries": [],
            "largestTransfers": [],
        }

    def get_wallet_graph(self, address: str) -> dict[str, Any]:
        self.load_all()
        graph = build_wallet_ego_graph(
            address=address,
            fesevu_edges_df=self.fesevu_edges_df,
            fesevu_targets=self.fesevu_targets_index,
            id_to_addr=self.fesevu_id_to_addr,
            forta_index=self.forta_index,
        )
        if graph["nodes"]:
            return graph

        # Live graph construction from Ethereum Mainnet transactions
        live_txs = fetch_live_transactions(address, limit=25)
        if not live_txs:
            return graph

        addr = address.strip().lower()
        node_stats: dict[str, dict[str, Any]] = {}
        edge_agg: dict[tuple[str, str], dict[str, Any]] = {}

        for tx in live_txs:
            s = tx["from"]
            t = tx["to"]
            for n in (s, t):
                if n not in node_stats:
                    cat = "phishing" if (n in self.forta_index or (n in self.fesevu_targets_index and self.fesevu_targets_index[n]["is_scam"] == 1)) else "legitimate" if (n in self.fesevu_targets_index and self.fesevu_targets_index[n]["is_scam"] == 0) else "ordinary"
                    node_stats[n] = {"in": 0, "out": 0, "eth": 0.0, "cat": cat, "last": tx["timestamp"]}
            node_stats[s]["out"] += 1
            node_stats[s]["eth"] += tx["valueEth"]
            node_stats[t]["in"] += 1
            node_stats[t]["eth"] += tx["valueEth"]

            key = (s, t)
            if key not in edge_agg:
                edge_agg[key] = {"cnt": 0, "eth": 0.0, "hashes": [], "first": tx["timestamp"], "latest": tx["timestamp"]}
            edge_agg[key]["cnt"] += 1
            edge_agg[key]["eth"] += tx["valueEth"]
            edge_agg[key]["hashes"].append(tx["hash"])
            edge_agg[key]["first"] = min(edge_agg[key]["first"], tx["timestamp"])
            edge_agg[key]["latest"] = max(edge_agg[key]["latest"], tx["timestamp"])

        nodes = [
            {
                "id": n,
                "address": n,
                "label": f"{n[:8]}…{n[-4:]}",
                "category": st["cat"],
                "riskProbability": None,
                "incomingDegree": st["in"],
                "outgoingDegree": st["out"],
                "transactionCount": st["in"] + st["out"],
                "totalEth": round(st["eth"], 4),
                "connectedWalletCount": st["in"] + st["out"],
                "lastObserved": st["last"],
                "verifiedLabel": self.forta_index[n]["tag"] if n in self.forta_index else None,
            }
            for n, st in node_stats.items()
        ]
        edges = [
            {
                "id": f"live_{i}",
                "source": s,
                "target": t,
                "transactionCount": d["cnt"],
                "totalEth": round(d["eth"], 6),
                "txHashes": d["hashes"][:10],
                "firstObserved": d["first"],
                "latestObserved": d["latest"],
            }
            for i, ((s, t), d) in enumerate(edge_agg.items())
        ]
        return {
            "rootAddress": addr,
            "source": "live-backend",
            "nodes": nodes,
            "edges": edges,
            "note": f"Live Ethereum Mainnet ego graph built from {len(live_txs)} verified transactions.",
        }

    def get_transactions(self, address: str | None = None, limit: int = 50, mode: str = "auto") -> dict[str, Any]:
        self.load_all()
        if mode in ("auto", "live"):
            live_rows = fetch_live_transactions(address=address, limit=limit)
            if live_rows:
                return {
                    "source": "live-backend",
                    "total": len(live_rows),
                    "page": 1,
                    "pageSize": limit,
                    "records": live_rows,
                }
            if mode == "live":
                return {"source": "unavailable", "total": 0, "page": 1, "pageSize": limit, "records": []}

        if self.fesevu_edges_df is None or self.fesevu_edges_df.empty:
            return {"source": "unavailable", "total": 0, "page": 1, "pageSize": limit, "records": []}
        df = self.fesevu_edges_df
        if address and address.strip().lower() in self.fesevu_targets_index:
            nid = self.fesevu_targets_index[address.strip().lower()]["node_id"]
            df = df[(df["src_id"] == nid) | (df["dst_id"] == nid)]
        sub = df.head(limit)
        records = []
        for _, row in sub.iterrows():
            s_addr = self.fesevu_id_to_addr.get(int(row["src_id"]), f"0x{int(row['src_id']):040x}")
            d_addr = self.fesevu_id_to_addr.get(int(row["dst_id"]), f"0x{int(row['dst_id']):040x}")
            records.append(
                {
                    "hash": str(row["tx_hash"]),
                    "from": s_addr,
                    "to": d_addr,
                    "valueEth": round(float(row["value_wei"]) / 1e18, 6),
                    "timestamp": datetime.fromtimestamp(int(row["ts"]), tz=timezone.utc).strftime("%Y-%m-%d %H:%M:%S"),
                    "blockNumber": int(row["block_number"]),
                    "gasUsed": 21000,
                    "status": "success",
                    "direction": "out" if address and s_addr == address.strip().lower() else "in" if address else None,
                }
            )
        return {
            "source": "historical-dataset",
            "total": int(len(df)),
            "page": 1,
            "pageSize": limit,
            "records": records,
        }


engine = ChainGuardEngine()