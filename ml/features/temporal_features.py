"""Temporal cadence feature extraction."""

from __future__ import annotations
import numpy as np
import pandas as pd

TEMPORAL_FEATURE_COLS = [
    "Avg min between sent tnx",
    "Avg min between received tnx",
    "Time Diff between first and last (Mins)",
]

def select_temporal_features(df: pd.DataFrame) -> pd.DataFrame:
    cols = [c for c in TEMPORAL_FEATURE_COLS if c in df.columns]
    out = df[cols].copy().fillna(0.0)
    total_tx = df.get("total transactions (including tnx to create contract", pd.Series(0.0, index=df.index)).astype(float)
    span_mins = df.get("Time Diff between first and last (Mins)", pd.Series(1.0, index=df.index)).astype(float)
    out["tx_frequency_per_day"] = total_tx / np.maximum(span_mins / 1440.0, 1.0 / 24.0)
    return out.replace([np.inf, -np.inf], 0.0).fillna(0.0)