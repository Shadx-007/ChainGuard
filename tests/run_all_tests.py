"""Standalone ChainGuard test runner (works with or without pytest installed)."""

from __future__ import annotations

import json
import os
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

# Ensure unit test client does not fail if FASTAPI_BEARER_TOKEN is unset or set
from tests.integration import test_api_and_ml


def run_unit_and_integration() -> None:
    tests = [
        ("FastAPI health & loaded models (RF, XGBoost, GCN)", test_api_and_ml.test_health_and_models_loaded),
        ("ML evaluation metrics (ROC-AUC, PR-AUC, Confusion Matrix)", test_api_and_ml.test_models_metrics_endpoint),
        ("XGBoost inference on address_data_combined.csv wallet", test_api_and_ml.test_wallet_analysis_real_fraud_csv_address),
        ("Forta historical phishing registry match", test_api_and_ml.test_wallet_analysis_forta_phishing_address),
        ("Datasets overview (Forta + Fraud CSV + fesevu HF)", test_api_and_ml.test_datasets_overview_endpoint),
        ("fesevu parquet transactions & ego-graph lookup", test_api_and_ml.test_transactions_and_graph_from_fesevu),
    ]
    print("=== Running ChainGuard ML + FastAPI Integration Tests ===")
    for name, fn in tests:
        fn()
        print(f"  [PASS] {name}")


def run_live_http_smoke(web_base: str = "http://127.0.0.1:3000") -> None:
    print(f"\n=== Checking Live Next.js + FastAPI Endpoints at {web_base} ===")
    with urllib.request.urlopen(f"{web_base}/api/v1/health", timeout=5) as r:
        health = json.loads(r.read().decode("utf-8"))
    print(f"  [PASS] GET /api/v1/health -> status={health.get('status')}, backendConnected={health.get('backendConnected')}, models={health.get('loadedModels')}")

    with urllib.request.urlopen(f"{web_base}/api/v1/models", timeout=5) as r:
        models = json.loads(r.read().decode("utf-8"))
    print(f"  [PASS] GET /api/v1/models -> available={models.get('available')}, count={len(models.get('models', []))}")

    req = urllib.request.Request(
        f"{web_base}/api/v1/wallet/analyze",
        data=json.dumps({"address": "0x87d884aaa6ff9e9b6014631b0abae80b53953fb8"}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=8) as r:
        wallet = json.loads(r.read().decode("utf-8"))
    print(f"  [PASS] POST /api/v1/wallet/analyze -> outcome={wallet.get('outcome')}, prob={wallet.get('predictedProbability')}, model={wallet.get('modelVersion')}")


def run_supabase_auth_probe() -> None:
    supa_url = "https://gmqxpptiveozprxuvuwq.supabase.co"
    supa_key = "sb_publishable_JzA8qzME7a9qK3nefMeaXQ_EyYhaw9Y"
    print("\n=== Checking Supabase Auth Endpoint Reachability ===")
    req = urllib.request.Request(
        f"{supa_url}/auth/v1/settings",
        headers={"apikey": supa_key},
    )
    with urllib.request.urlopen(req, timeout=6) as r:
        cfg = json.loads(r.read().decode("utf-8"))
    print(f"  [PASS] Supabase Auth reachable -> email_enabled={cfg.get('external', {}).get('email')}, disable_signup={cfg.get('disable_signup')}")


if __name__ == "__main__":
    run_unit_and_integration()
    run_live_http_smoke(os.getenv("CHAINGUARD_WEB_URL", "http://127.0.0.1:3000"))
    run_supabase_auth_probe()
    print("\nAll checks completed.")