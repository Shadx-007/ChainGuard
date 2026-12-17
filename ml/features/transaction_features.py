"""Transaction-level feature extraction."""

from __future__ import annotations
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

def select_transaction_features(df: pd.DataFrame) -> pd.DataFrame:
    cols = [c for c in TRANSACTION_FEATURE_COLS if c in df.columns]
    return df[cols].fillna(0.0)