"""Integration tests for ChainGuard ML pipeline, HuggingFace loaders, Graph Engine, and FastAPI."""

from __future__ import annotations

import sys
from pathlib import Path

from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from services.api.app.config import settings  # noqa: E402
from services.api.app.main import app  # noqa: E402
from services.api.app.services.ml_service import engine  # noqa: E402

client = TestClient(app)


def _auth_headers() -> dict[str, str]:
    tok = settings.FASTAPI_BEARER_TOKEN.strip()
    return {"Authorization": f"Bearer {tok}"} if tok else {}


def test_health_and_models_loaded() -> None:
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["backendConnected"] is True
    assert body["mlModelLoaded"] is True
    assert body["databaseConnected"] is True
    assert body["ethereumProviderConnected"] is True
    assert "xgboost" in body["loadedModels"]
    assert "random_forest" in body["loadedModels"]


def test_models_metrics_endpoint() -> None:
    if settings.FASTAPI_BEARER_TOKEN.strip():
        unauth = client.get("/api/v1/models/metrics")
        assert unauth.status_code == 401

    res = client.get("/api/v1/models/metrics", headers=_auth_headers())
    assert res.status_code == 200
    body = res.json()
    assert body["available"] is True
    assert len(body["models"]) == 3
    xgb = next(m for m in body["models"] if m["modelKey"] == "xgboost")
    assert xgb["rocAuc"] > 0.90
    assert xgb["confusionMatrix"]["tp"] > 0


def test_wallet_analysis_real_fraud_csv_address() -> None:
    engine.load_all()
    sample_addr = next(iter(engine.fraud_index.keys()))
    res = client.post("/api/v1/wallet/analyze", json={"address": sample_addr}, headers=_auth_headers())
    assert res.status_code == 200
    body = res.json()
    assert body["predictedProbability"] is not None
    assert len(body["features"]) > 0


def test_wallet_analysis_forta_phishing_address() -> None:
    res = client.post(
        "/api/v1/wallet/analyze",
        json={"address": "0x000000000532b45f47779fce440748893b257865"},
        headers=_auth_headers(),
    )
    assert res.status_code == 200
    body = res.json()
    assert body["outcome"] == "phishing-associated"


def test_datasets_overview_endpoint() -> None:
    res = client.get("/api/v1/datasets", headers=_auth_headers())
    assert res.status_code == 200
    body = res.json()
    assert body["fortaUniqueAddresses"] >= 7000
    assert body["fraudCombinedAccounts"] == 13920
    assert body["fesevuGlobalTargets"] == 114739


def test_transactions_and_graph_from_fesevu() -> None:
    tx_res = client.get("/api/v1/transactions?limit=5&mode=historical", headers=_auth_headers())
    assert tx_res.status_code == 200
    tx_body = tx_res.json()
    assert tx_body["source"] == "historical-dataset"
    assert len(tx_body["records"]) == 5

    first_from = tx_body["records"][0]["from"]
    if first_from.startswith("0x") and first_from in engine.fesevu_targets_index:
        g_res = client.get(f"/api/v1/wallet/{first_from}/graph", headers=_auth_headers())
        assert g_res.status_code == 200