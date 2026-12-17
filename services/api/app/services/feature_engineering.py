"""Self-contained ChainGuard feature engineering matching ml/features/feature_pipeline.py."""

from __future__ import annotations
import numpy as np
import pandas as pd

TRANSACTION_FEATURE_COLS = [
    "Unique Received From Addresses",
    "min value received",
    "max value received",
    "avg val received",
    "min val sent",
    "avg val sent",
    "total transactions (including tnx to create contract",
    "total ether received",
    "total ether balance",
]

TEMPORAL_FEATURE_COLS = [
    "Avg min between sent tnx",
    "Avg min between received tnx",
    "Time Diff between first and last (Mins)",
]


def build_feature_matrix(df: pd.DataFrame, mode: str = "all") -> pd.DataFrame:
    df_clean = df.copy()
    df_clean.columns = [c.strip() for c in df_clean.columns]

    tx = df_clean[[c for c in TRANSACTION_FEATURE_COLS if c in df_clean.columns]].fillna(0.0)

    unique_in = df_clean.get("Unique Received From Addresses", pd.Series(0.0, index=df_clean.index)).astype(float)
    total_tx = df_clean.get("total transactions (including tnx to create contract", pd.Series(0.0, index=df_clean.index)).astype(float)
    eth_rec = df_clean.get("total ether received", pd.Series(0.0, index=df_clean.index)).astype(float)
    eth_bal = df_clean.get("total ether balance", pd.Series(0.0, index=df_clean.index)).astype(float)

    gr = pd.DataFrame(index=df_clean.index)
    gr["in_degree_proxy"] = unique_in
    gr["out_degree_proxy"] = np.maximum(total_tx - unique_in, 0.0)
    gr["pagerank_proxy"] = np.log1p(np.maximum(eth_rec, 0.0)) / (1.0 + np.log1p(np.maximum(total_tx, 0.0)))
    gr["betweenness_proxy"] = (unique_in * np.maximum(total_tx - unique_in, 0.0)) / np.maximum(total_tx ** 2, 1.0)
    gr["clustering_proxy"] = np.minimum(unique_in / np.maximum(total_tx, 1.0), 1.0)
    gr["flow_retention_ratio"] = eth_bal / np.maximum(eth_rec, 1e-6)
    gr = gr.replace([np.inf, -np.inf], 0.0).fillna(0.0)

    tm = df_clean[[c for c in TEMPORAL_FEATURE_COLS if c in df_clean.columns]].copy().fillna(0.0)
    span_mins = df_clean.get("Time Diff between first and last (Mins)", pd.Series(1.0, index=df_clean.index)).astype(float)
    tm["tx_frequency_per_day"] = total_tx / np.maximum(span_mins / 1440.0, 1.0 / 24.0)
    tm = tm.replace([np.inf, -np.inf], 0.0).fillna(0.0)

    avg_rec = df_clean.get("avg val received", pd.Series(0.0, index=df_clean.index)).astype(float)
    avg_sent = df_clean.get("avg val sent", pd.Series(0.0, index=df_clean.index)).astype(float)
    nb = pd.DataFrame(index=df_clean.index)
    nb["sweep_asymmetry"] = np.abs(avg_sent - avg_rec) / np.maximum(avg_sent + avg_rec, 1e-6)
    nb = nb.replace([np.inf, -np.inf], 0.0).fillna(0.0)

    if mode == "transaction":
        return tx
    if mode == "graph":
        return pd.concat([gr, nb], axis=1)
    if mode == "transaction_graph":
        return pd.concat([tx, gr, nb], axis=1)
    return pd.concat([tx, gr, tm, nb], axis=1)