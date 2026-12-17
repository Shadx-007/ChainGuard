"""Graph & structural feature extraction."""

from __future__ import annotations
import numpy as np
import pandas as pd

GRAPH_FEATURE_COLS = [
    "in_degree_proxy",
    "out_degree_proxy",
    "pagerank_proxy",
    "betweenness_proxy",
    "clustering_proxy",
]

def derive_structural_features(df: pd.DataFrame) -> pd.DataFrame:
    out = pd.DataFrame(index=df.index)
    unique_in = df.get("Unique Received From Addresses", pd.Series(0.0, index=df.index)).astype(float)
    total_tx = df.get("total transactions (including tnx to create contract", pd.Series(0.0, index=df.index)).astype(float)
    eth_rec = df.get("total ether received", pd.Series(0.0, index=df.index)).astype(float)
    eth_bal = df.get("total ether balance", pd.Series(0.0, index=df.index)).astype(float)

    out["in_degree_proxy"] = unique_in
    out["out_degree_proxy"] = np.maximum(total_tx - unique_in, 0.0)
    out["pagerank_proxy"] = np.log1p(np.maximum(eth_rec, 0.0)) / (1.0 + np.log1p(np.maximum(total_tx, 0.0)))
    out["betweenness_proxy"] = (unique_in * np.maximum(total_tx - unique_in, 0.0)) / np.maximum(total_tx ** 2, 1.0)
    out["clustering_proxy"] = np.minimum(unique_in / np.maximum(total_tx, 1.0), 1.0)
    out["flow_retention_ratio"] = eth_bal / np.maximum(eth_rec, 1e-6)
    return out.replace([np.inf, -np.inf], 0.0).fillna(0.0)