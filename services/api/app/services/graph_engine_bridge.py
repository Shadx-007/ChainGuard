"""Bridge between FastAPI service and graph-engine NetworkX builders."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
import pandas as pd


def build_wallet_ego_graph(
    address: str,
    fesevu_edges_df: pd.DataFrame | None,
    fesevu_targets: dict[str, dict[str, Any]],
    id_to_addr: dict[int, str],
    forta_index: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    addr = address.strip().lower()
    if fesevu_edges_df is None or addr not in fesevu_targets:
        return {
            "rootAddress": address,
            "source": "unavailable",
            "nodes": [],
            "edges": [],
            "note": "No local cached edge slice for this address; connect Etherscan API V2 for live k-hop graph construction.",
        }

    nid = fesevu_targets[addr]["node_id"]
    sub = fesevu_edges_df[(fesevu_edges_df["src_id"] == nid) | (fesevu_edges_df["dst_id"] == nid)].head(40)
    if sub.empty:
        return {
            "rootAddress": address,
            "source": "unavailable",
            "nodes": [],
            "edges": [],
            "note": "Address present in targets_global.parquet but has no edges in the 2015-08 cached slice.",
        }

    node_ids = set(sub["src_id"].tolist()) | set(sub["dst_id"].tolist())
    nodes: list[dict[str, Any]] = []
    for n in node_ids:
        n_addr = id_to_addr.get(int(n), f"node_{n}")
        in_d = int((sub["dst_id"] == n).sum())
        out_d = int((sub["src_id"] == n).sum())
        t_info = fesevu_targets.get(n_addr)
        category = "ordinary"
        verified_label = None
        if n_addr in forta_index or (t_info and t_info["is_scam"] == 1):
            category = "phishing"
            verified_label = "Scam / Phishing (fesevu / Forta)"
        elif t_info and t_info["is_scam"] == 0:
            category = "legitimate"
            verified_label = "Benign (fesevu)"
        nodes.append(
            {
                "id": n_addr,
                "address": n_addr,
                "label": f"{n_addr[:8]}…{n_addr[-4:]}" if n_addr.startswith("0x") else n_addr,
                "category": category,
                "riskProbability": None,
                "incomingDegree": in_d,
                "outgoingDegree": out_d,
                "transactionCount": in_d + out_d,
                "totalEth": 0.0,
                "connectedWalletCount": in_d + out_d,
                "lastObserved": None,
                "verifiedLabel": verified_label,
            }
        )

    edges: list[dict[str, Any]] = []
    for idx, row in sub.iterrows():
        s_addr = id_to_addr.get(int(row["src_id"]), f"node_{row['src_id']}")
        d_addr = id_to_addr.get(int(row["dst_id"]), f"node_{row['dst_id']}")
        eth_val = float(row["value_wei"]) / 1e18
        ts_str = datetime.fromtimestamp(int(row["ts"]), tz=timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
        edges.append(
            {
                "id": f"e_{idx}",
                "source": s_addr,
                "target": d_addr,
                "transactionCount": 1,
                "totalEth": round(eth_val, 6),
                "txHashes": [str(row["tx_hash"])],
                "firstObserved": ts_str,
                "latestObserved": ts_str,
            }
        )

    return {
        "rootAddress": address,
        "source": "historical-dataset",
        "nodes": nodes,
        "edges": edges,
        "note": "Extracted from fesevu/ethereum_fraud_dataset_by_activity (edges_by_month 2015-08).",
    }