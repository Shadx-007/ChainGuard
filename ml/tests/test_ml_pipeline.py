"""Unit tests for ChainGuard ML feature engineering, baselines, GCN, and metrics."""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import torch

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from ml.data.ingestion.load_local_datasets import load_combined_ethereum_fraud_csv
from ml.evaluation.metrics import compute_classification_report
from ml.features.feature_pipeline import build_feature_matrix
from ml.models.baseline.random_forest import make_random_forest
from ml.models.baseline.xgboost_model import make_xgboost
from ml.models.graph_neural_networks.gcn import CosineSimilarityGCN, build_knn_normalized_adj


def test_feature_pipeline_modes() -> None:
    df = load_combined_ethereum_fraud_csv(
        ROOT / "ml" / "Ethereum-Fraud-Detection-main" / "Data" / "address_data_combined.csv"
    ).head(64)
    tx_only = build_feature_matrix(df, mode="transaction")
    graph_only = build_feature_matrix(df, mode="graph")
    full = build_feature_matrix(df, mode="all")

    assert tx_only.shape[0] == 64
    assert graph_only.shape[0] == 64
    assert full.shape[1] > tx_only.shape[1]
    assert not full.isna().any().any()


def test_baselines_and_metrics_smoke() -> None:
    df = load_combined_ethereum_fraud_csv(
        ROOT / "ml" / "Ethereum-Fraud-Detection-main" / "Data" / "address_data_combined.csv"
    )
    sample = df.groupby("FLAG", group_keys=False).head(60)
    X = build_feature_matrix(sample, mode="all").values
    y = sample["FLAG"].astype(int).values

    rf = make_random_forest(random_state=42)
    rf.fit(X, y)
    prob_rf = rf.predict_proba(X)[:, 1]
    rep_rf = compute_classification_report(y, prob_rf)
    assert rep_rf["rocAuc"] > 0.85

    xgb = make_xgboost(random_state=42)
    xgb.fit(X, y)
    prob_xgb = xgb.predict_proba(X)[:, 1]
    rep_xgb = compute_classification_report(y, prob_xgb)
    assert rep_xgb["rocAuc"] > 0.85


def test_gcn_forward_pass() -> None:
    x = np.random.default_rng(42).normal(size=(24, 12)).astype(np.float32)
    adj = build_knn_normalized_adj(x, k=4)
    model = CosineSimilarityGCN(in_features=12, hidden_dim=16, dropout=0.1)
    out = model(torch.from_numpy(x), adj)
    assert out.shape == (24,)