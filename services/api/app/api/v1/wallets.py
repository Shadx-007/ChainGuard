import re
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from services.api.app.services.ml_service import engine

router = APIRouter(tags=["wallets"])
ETH_RE = re.compile(r"^0x[a-fA-F0-9]{40}$")


class WalletAnalyzeRequest(BaseModel):
    address: str = Field(..., pattern=r"^0x[a-fA-F0-9]{40}$")


@router.post("/wallet/analyze")
def analyze_wallet(req: WalletAnalyzeRequest):
    return engine.analyze_wallet(req.address)


@router.get("/wallet/{address}")
def get_wallet(address: str):
    if not ETH_RE.match(address):
        raise HTTPException(status_code=400, detail="Invalid Ethereum address.")
    return engine.analyze_wallet(address)


@router.get("/wallet/{address}/features")
def get_wallet_features(address: str):
    if not ETH_RE.match(address):
        raise HTTPException(status_code=400, detail="Invalid Ethereum address.")
    res = engine.analyze_wallet(address)
    return {"address": address, "features": res["features"]}


@router.get("/wallet/{address}/risk")
def get_wallet_risk(address: str):
    if not ETH_RE.match(address):
        raise HTTPException(status_code=400, detail="Invalid Ethereum address.")
    res = engine.analyze_wallet(address)
    return {
        "address": address,
        "outcome": res["outcome"],
        "riskCategory": res["riskCategory"],
        "predictedProbability": res["predictedProbability"],
        "decisionThreshold": res["decisionThreshold"],
        "modelVersion": res["modelVersion"],
    }


@router.get("/wallet/{address}/transactions")
def get_wallet_transactions(address: str, mode: str = "auto"):
    if not ETH_RE.match(address):
        raise HTTPException(status_code=400, detail="Invalid Ethereum address.")
    return engine.get_transactions(address=address, mode=mode)


@router.get("/wallet/{address}/graph")
def get_wallet_graph(address: str):
    if not ETH_RE.match(address):
        raise HTTPException(status_code=400, detail="Invalid Ethereum address.")
    return engine.get_wallet_graph(address)