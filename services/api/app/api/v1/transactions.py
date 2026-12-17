from fastapi import APIRouter
from services.api.app.services.ml_service import engine

router = APIRouter(tags=["transactions"])


@router.get("/transactions")
def list_transactions(limit: int = 50, mode: str = "auto"):
    return engine.get_transactions(limit=min(limit, 200), mode=mode)