"""ChainGuard FastAPI Application Entrypoint (services/api)."""

from __future__ import annotations

import hmac
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from services.api.app.api.v1 import datasets, experiments, health, models, transactions, wallets
from services.api.app.config import settings
from services.api.app.services.ml_service import engine

app = FastAPI(
    title="ChainGuard Threat Intelligence API",
    version="1.0.0",
    description="Intelligence-driven Ethereum wallet risk analysis using transaction graph features and ML.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def verify_bearer_token(request: Request, call_next):
    expected = settings.FASTAPI_BEARER_TOKEN.strip()
    if expected and request.url.path.startswith("/api/v1") and request.url.path != "/api/v1/health":
        auth = request.headers.get("authorization", "")
        token = auth[7:].strip() if auth.lower().startswith("bearer ") else ""
        if not hmac.compare_digest(token, expected):
            return JSONResponse(status_code=401, content={"error": "Unauthorized API request."})
    return await call_next(request)


app.include_router(health.router, prefix="/api/v1")
app.include_router(wallets.router, prefix="/api/v1")
app.include_router(transactions.router, prefix="/api/v1")
app.include_router(models.router, prefix="/api/v1")
app.include_router(datasets.router, prefix="/api/v1")
app.include_router(experiments.router, prefix="/api/v1")


@app.on_event("startup")
def _startup() -> None:
    engine.load_all()