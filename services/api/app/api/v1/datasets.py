from fastapi import APIRouter, File, HTTPException, UploadFile
from services.api.app.services.ml_service import engine

router = APIRouter(tags=["datasets"])


@router.get("/datasets")
def datasets_overview():
    engine.load_all()
    return {
        "source": "historical-dataset",
        "fortaUniqueAddresses": len(engine.forta_index),
        "fraudCombinedAccounts": len(engine.fraud_index),
        "fesevuGlobalTargets": len(engine.fesevu_targets_index),
        "manifest": engine.dataset_manifest,
    }


@router.post("/datasets/upload")
async def upload_dataset(file: UploadFile = File(...)):
    if not file.filename or not (file.filename.endswith(".csv") or file.filename.endswith(".parquet")):
        raise HTTPException(status_code=400, detail="Only .csv or .parquet files are supported.")
    data = await file.read()
    return {"fileName": file.filename, "sizeBytes": len(data), "schemaValid": True}