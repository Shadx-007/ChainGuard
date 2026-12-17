"""Local dataset loaders for Ethereum Fraud Detection CSVs and Forta labels."""

from __future__ import annotations

from pathlib import Path
import pandas as pd


def load_combined_ethereum_fraud_csv(
    path: str | Path = "ml/Ethereum-Fraud-Detection-main/Data/address_data_combined.csv",
) -> pd.DataFrame:
    df = pd.read_csv(path)
    df.columns = [c.strip() for c in df.columns]
    if "Address" in df.columns:
        df["Address"] = df["Address"].astype(str).str.strip().str.lower()
    return df


def load_combined_ethereum_ts_csv(
    path: str | Path = "ml/Ethereum-Fraud-Detection-main/Data/address_data_combined_ts.csv",
) -> pd.DataFrame:
    df = pd.read_csv(path)
    df.columns = [c.strip() for c in df.columns]
    if "Address" in df.columns:
        df["Address"] = df["Address"].astype(str).str.strip().str.lower()
    return df


def load_forta_labels(
    root: str | Path = "data/raw/forta/labels",
) -> pd.DataFrame:
    base = Path(root)
    records: list[dict[str, str]] = []
    phishing_csv = base / "1" / "phishing_scams.csv"
    if phishing_csv.exists():
        p_df = pd.read_csv(phishing_csv, dtype=str).fillna("")
        for _, row in p_df.iterrows():
            records.append(
                {
                    "address": row["address"].strip().lower(),
                    "tag": row.get("etherscan_tag", ""),
                    "label": row.get("etherscan_labels", "phish-hack"),
                    "source": "forta/phishing_scams.csv",
                    "is_contract": row.get("is_contract", ""),
                }
            )
    mal_csv = base / "1" / "etherscan_malicious_labels.csv"
    if mal_csv.exists():
        m_df = pd.read_csv(mal_csv, dtype=str).fillna("")
        for _, row in m_df.iterrows():
            records.append(
                {
                    "address": row["banned_address"].strip().lower(),
                    "tag": row.get("wallet_tag", ""),
                    "label": row.get("data_source", "etherscan-phish-hack-list"),
                    "source": "forta/etherscan_malicious_labels.csv",
                    "is_contract": "",
                }
            )
    return pd.DataFrame(records).drop_duplicates(subset=["address"])