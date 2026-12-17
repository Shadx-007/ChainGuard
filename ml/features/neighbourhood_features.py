"""Neighbourhood risk exposure features."""

from __future__ import annotations
import numpy as np
import pandas as pd


def compute_neighbourhood_proxy(df: pd.DataFrame) -> pd.DataFrame:
    out = pd.DataFrame(index=df.index)
    avg_rec = df.get("avg val received", pd.Series(0.0, index=df.index)).astype(float)
    avg_sent = df.get("avg val sent", pd.Series(0.0, index=df.index)).astype(float)
    out["sweep_asymmetry"] = np.abs(avg_sent - avg_rec) / np.maximum(avg_sent + avg_rec, 1e-6)
    return out.replace([np.inf, -np.inf], 0.0).fillna(0.0)