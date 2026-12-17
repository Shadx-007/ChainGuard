from __future__ import annotations
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from fastapi import APIRouter
from app.config import settings
from app.services.ethereum_provider import check_ethereum_rpc_block, check_supabase_connected
from app.services.ml_service import engine

router = APIRouter(tags=["health"])

_HEALTH_CACHE: dict[str, object] = {"ts": 0.0, "block": None, "supa": False}


@router.get("/health")
def health():
    engine.load_all()
    loaded = []
    if engine.rf_model is not None:
        loaded.append("random_forest")
    if engine.xgb_model is not None:
        loaded.append("xgboost")
    if (settings.REGISTRY_DIR / "gcn.pt").exists() or (engine.evaluation_report and engine.evaluation_report.get("available")):
        loaded.append("gcn")

    now_mono = time.monotonic()
    if now_mono - float(_HEALTH_CACHE["ts"]) > 15.0 or _HEALTH_CACHE["block"] is None:
        with ThreadPoolExecutor(max_workers=2) as pool:
            f_rpc = pool.submit(check_ethereum_rpc_block)
            f_supa = pool.submit(check_supabase_connected)
            latest_block = f_rpc.result()
            supa_ok = f_supa.result()
        _HEALTH_CACHE["ts"] = now_mono
        _HEALTH_CACHE["block"] = latest_block
        _HEALTH_CACHE["supa"] = supa_ok
    else:
        latest_block = _HEALTH_CACHE["block"]
        supa_ok = bool(_HEALTH_CACHE["supa"])

    return {
        "status": "online",
        "service": "ChainGuard FastAPI (services/api)",
        "version": "1.0.0",
        "backendConnected": True,
        "databaseConnected": supa_ok,
        "ethereumProviderConnected": latest_block is not None or bool(settings.ETHERSCAN_API_KEY),
        "latestBlock": latest_block,
        "mlModelLoaded": len(loaded) > 0,
        "loadedModels": loaded,
        "historicalDatasetAvailable": len(engine.forta_index) > 0 or len(engine.fraud_index) > 0,
        "checkedAt": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/network/status")
def network_status():
    latest_block = check_ethereum_rpc_block()
    return {
        "network": "Ethereum Mainnet",
        "chainId": 1,
        "latestBlock": latest_block,
        "providerStatus": "connected" if latest_block is not None else "not-configured",
        "lastSyncedAt": datetime.now(timezone.utc).isoformat() if latest_block is not None else None,
    }