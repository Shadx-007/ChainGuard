"""Unified ChainGuard feature pipeline across transaction, graph, temporal, and neighbourhood families."""

from __future__ import annotations
import pandas as pd
from ml.features.transaction_features import select_transaction_features
from ml.features.graph_features import derive_structural_features
from ml.features.temporal_features import select_temporal_features
from ml.features.neighbourhood_features import compute_neighbourhood_proxy


def build_feature_matrix(df: pd.DataFrame, mode: str = "all") -> pd.DataFrame:
    df_clean = df.copy()
    df_clean.columns = [c.strip() for c in df_clean.columns]

    tx = select_transaction_features(df_clean)
    gr = derive_structural_features(df_clean)
    tm = select_temporal_features(df_clean)
    nb = compute_neighbourhood_proxy(df_clean)

    if mode == "transaction":
        return tx
    if mode == "graph":
        return pd.concat([gr, nb], axis=1)
    if mode == "transaction_graph":
        return pd.concat([tx, gr, nb], axis=1)
    return pd.concat([tx, gr, tm, nb], axis=1)