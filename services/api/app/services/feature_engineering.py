"""Zero-dependency pure-Python feature engineering matching ml/features/feature_pipeline.py."""

from __future__ import annotations

import math
from typing import Any

FEATURE_COLUMNS = [
    "Unique Received From Addresses",
    "min value received",
    "max value received",
    "avg val received",
    "min val sent",
    "avg val sent",
    "total transactions (including tnx to create contract",
    "total ether received",
    "total ether balance",
    "in_degree_proxy",
    "out_degree_proxy",
    "pagerank_proxy",
    "betweenness_proxy",
    "clustering_proxy",
    "flow_retention_ratio",
    "Avg min between sent tnx",
    "Avg min between received tnx",
    "Time Diff between first and last (Mins)",
    "tx_frequency_per_day",
    "sweep_asymmetry",
]


def _f(row: dict[str, Any], key: str, default: float = 0.0) -> float:
    raw = row.get(key)
    if raw is None or raw == "":
        return default
    try:
        val = float(raw)
        return default if (math.isnan(val) or math.isinf(val)) else val
    except (TypeError, ValueError):
        return default


def build_feature_dict(row_raw: dict[str, Any]) -> dict[str, float]:
    row = {str(k).strip(): v for k, v in row_raw.items()}

    unique_in = _f(row, "Unique Received From Addresses")
    min_rec = _f(row, "min value received")
    max_rec = _f(row, "max value received")
    avg_rec = _f(row, "avg val received")
    min_sent = _f(row, "min val sent")
    avg_sent = _f(row, "avg val sent")
    total_tx = _f(row, "total transactions (including tnx to create contract")
    eth_rec = _f(row, "total ether received")
    eth_bal = _f(row, "total ether balance")
    avg_min_sent = _f(row, "Avg min between sent tnx")
    avg_min_rec = _f(row, "Avg min between received tnx")
    span_mins = _f(row, "Time Diff between first and last (Mins)", 1.0)

    out_deg = max(total_tx - unique_in, 0.0)
    pagerank_proxy = math.log1p(max(eth_rec, 0.0)) / (1.0 + math.log1p(max(total_tx, 0.0)))
    betweenness_proxy = (unique_in * out_deg) / max(total_tx ** 2, 1.0)
    clustering_proxy = min(unique_in / max(total_tx, 1.0), 1.0)
    flow_retention = eth_bal / max(eth_rec, 1e-6)
    tx_freq = total_tx / max(span_mins / 1440.0, 1.0 / 24.0)
    sweep_asym = abs(avg_sent - avg_rec) / max(avg_sent + avg_rec, 1e-6)

    return {
        "Unique Received From Addresses": unique_in,
        "min value received": min_rec,
        "max value received": max_rec,
        "avg val received": avg_rec,
        "min val sent": min_sent,
        "avg val sent": avg_sent,
        "total transactions (including tnx to create contract": total_tx,
        "total ether received": eth_rec,
        "total ether balance": eth_bal,
        "in_degree_proxy": unique_in,
        "out_degree_proxy": out_deg,
        "pagerank_proxy": pagerank_proxy,
        "betweenness_proxy": betweenness_proxy,
        "clustering_proxy": clustering_proxy,
        "flow_retention_ratio": flow_retention,
        "Avg min between sent tnx": avg_min_sent,
        "Avg min between received tnx": avg_min_rec,
        "Time Diff between first and last (Mins)": span_mins,
        "tx_frequency_per_day": tx_freq,
        "sweep_asymmetry": sweep_asym,
    }