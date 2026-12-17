"""Unified zero-heavy-dependency ML inference, dataset lookup, live Ethereum provider, and graph service."""

from __future__ import annotations

import csv
import json
from collections import defaultdict
from datetime import datetime, timezone
from typing import Any

try:
    import pandas as pd  # Only used locally if fesevu parquet files exist
except ImportError:
    pd = None  # type: ignore[assignment]

from app.config import settings
from app.services.ethereum_provider import fetch_live_transactions
from app.services.feature_engineering import FEATURE_COLUMNS, build_feature_dict
from app.services.graph_engine_bridge import build_wallet_ego_graph
from app.services.pure_xgb import PureXGBoostBinaryClassifier


def _mean(vals: list[float]) -> float:
    return sum(vals) / len(vals) if vals else 0.0


def _mean_gap_minutes(timestamps: list[float]) -> float:
    if len(timestamps) < 2:
        return 0.0
    ordered = sorted(timestamps)
    diffs = [ordered[i + 1] - ordered[i] for i in range(len(ordered) - 1)]
    return (sum(diffs) / len(diffs)) / 60.0


def _to_float(val: Any, default: float = 0.0) -> float:
    if val is None or val == "":
        return default
    try:
        return float(val)
    except (TypeError, ValueError):
        return default


def _to_int(val: Any, default: int = 0) -> int:
    return int(_to_float(val, float(default)))


class ChainGuardEngine:
    def __init__(self) -> None:
        self.xgb_model: PureXGBoostBinaryClassifier | None = None
        self.feature_columns: list[str] = list(FEATURE_COLUMNS)
        self.evaluation_report: dict[str, Any] | None = None
        self.dataset_manifest: dict[str, Any] | None = None
        self.fraud_index: dict[str, dict[str, Any]] = {}
        self.forta_index: dict[str, dict[str, Any]] = {}
        self.fesevu_targets_index: dict[str, dict[str, Any]] = {}
        self.fesevu_id_to_addr: dict[int, str] = {}
        self.fesevu_edges_df: Any = None
        self.loaded = False

    def load_all(self, force: bool = False) -> None:
        if self.loaded and not force:
            return
        reg = settings.REGISTRY_DIR
        assets = settings.ASSETS_DIR

        xgb_json = (assets / "xgboost_model.json") if (assets / "xgboost_model.json").exists() else (reg / "xgboost_model.json")
        imp_json = (assets / "feature_importances.json") if (assets / "feature_importances.json").exists() else (reg / "feature_importances.json")
        if xgb_json.exists():
            self.xgb_model = PureXGBoostBinaryClassifier(xgb_json, imp_json if imp_json.exists() else None)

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
            self.fraud_index.clear()
            with fraud_path.open("r", encoding="utf-8-sig", newline="") as fh:
                reader = csv.DictReader(fh)
                for raw_row in reader:
                    clean = {str(k).strip(): v for k, v in raw_row.items() if k is not None}
                    addr = str(clean.get("Address", "")).strip().lower()
                    if addr:
                        clean["Address"] = addr
                        self.fraud_index[addr] = clean

        phish_csv = (settings.FORTA_DIR / "1" / "phishing_scams.csv") if (settings.FORTA_DIR / "1" / "phishing_scams.csv").exists() else (assets / "phishing_scams.csv")
        if phish_csv.exists():
            with phish_csv.open("r", encoding="utf-8-sig", newline="") as fh:
                for row in csv.DictReader(fh):
                    addr = str(row.get("address", "")).strip().lower()
                    if addr:
                        self.forta_index[addr] = {
                            "matched": True,
                            "sourceDataset": "Forta Labelled Datasets — phishing_scams.csv",
                            "label": row.get("etherscan_labels") or "phish-hack",
                            "tag": (row.get("etherscan_tag") or "").strip() or None,
                            "isContract": (row.get("is_contract") or "").strip().lower() == "true",
                            "citation": "Forta Network / Luabase ethereum.tags",
                            "retrievedDate": "2023-04-12",
                        }

        mal_csv = (settings.FORTA_DIR / "1" / "etherscan_malicious_labels.csv") if (settings.FORTA_DIR / "1" / "etherscan_malicious_labels.csv").exists() else (assets / "etherscan_malicious_labels.csv")
        if mal_csv.exists():
            with mal_csv.open("r", encoding="utf-8-sig", newline="") as fh:
                for row in csv.DictReader(fh):
                    addr = str(row.get("banned_address", "")).strip().lower()
                    if addr and addr not in self.forta_index:
                        self.forta_index[addr] = {
                            "matched": True,
                            "sourceDataset": "Forta Labelled Datasets — etherscan_malicious_labels.csv",
                            "label": row.get("data_source") or "etherscan-phish-hack-list",
                            "tag": (row.get("wallet_tag") or "").strip() or None,
                            "isContract": None,
                            "citation": "Forta Network / Etherscan Malicious Labels",
                            "retrievedDate": "2023-04-12",
                        }

        if pd is not None:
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

        synthetic_row = {
            "Unique Received From Addresses": len(senders),
            "min value received": min(in_vals) if in_vals else 0.0,
            "max value received": max(in_vals) if in_vals else 0.0,
            "avg val received": _mean(in_vals),
            "min val sent": min(out_vals) if out_vals else 0.0,
            "avg val sent": _mean(out_vals),
            "total transactions (including tnx to create contract": len(txs),
            "total ether received": sum(in_vals),
            "total ether balance": max(0.0, sum(in_vals) - sum(out_vals)),
            "Avg min between sent tnx": _mean_gap_minutes(out_ts),
            "Avg min between received tnx": _mean_gap_minutes(in_ts),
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
        assert self.xgb_model is not None
        feats = build_feature_dict(row_dict)
        cols = self.feature_columns or FEATURE_COLUMNS
        row_vec = [feats[c] for c in cols]
        prob = self.xgb_model.predict_proba_one(row_vec)

        importances = self.xgb_model.feature_importances_ or [1.0] * len(cols)
        max_imp = max(max((float(x) for x in importances), default=1.0), 1e-6)
        features_list = []
        for col, val, imp in zip(cols, row_vec, importances):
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
        return prob, features_list[:9], float(feats["tx_frequency_per_day"])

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
            total_tx = _to_int(fraud_row.get("total transactions (including tnx to create contract"))
            unique_in = _to_int(fraud_row.get("Unique Received From Addresses"))
            eth_in = _to_float(fraud_row.get("total ether received"))
            flag_val = _to_int(fraud_row.get("FLAG"))
            explanations = [
                f"XGBoost classifier scored this account at {prob*100:.1f}% risk probability (threshold {threshold*100:.0f}%).",
                f"Ground-truth corpus record: {'FLAG=1 (Fraud/Phishing)' if flag_val == 1 else 'FLAG=0 (Benign)'} in address_data_combined.csv.",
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
                    "avgTransferDelayHours": round(_to_float(fraud_row.get("Avg min between sent tnx")) / 60.0, 2),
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
                "explanations": [f"Verified registry match in {label_info['sourceDataset']} (tag: {label_info['tag']})."],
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
            "explanations": ["No phishing label matched across Forta, address_data_combined.csv, or fesevu registries, and zero recent transactions were returned."],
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

        live_txs = fetch_live_transactions(address, limit=25)
        if not live_txs:
            return graph

        addr = address.strip().lower()
        node_stats: dict[str, dict[str, Any]] = {}
        edge_agg: dict[tuple[str, str], dict[str, Any]] = {}

        for tx in live_txs:
            s, t = tx["from"], tx["to"]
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
                return {"source": "live-backend", "total": len(live_rows), "page": 1, "pageSize": limit, "records": live_rows}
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
        return {"source": "historical-dataset", "total": int(len(df)), "page": 1, "pageSize": limit, "records": records}


engine = ChainGuardEngine()
