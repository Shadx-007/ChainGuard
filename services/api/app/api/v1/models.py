from fastapi import APIRouter
from services.api.app.services.ml_service import engine

router = APIRouter(tags=["models"])


@router.get("/models")
def list_models():
    engine.load_all()
    if engine.evaluation_report:
        return engine.evaluation_report
    return {"source": "unavailable", "available": False, "models": [], "note": "MODEL RESULTS NOT YET AVAILABLE."}


@router.get("/models/metrics")
def model_metrics():
    return list_models()


@router.get("/models/confusion-matrix")
def confusion_matrices():
    engine.load_all()
    if not engine.evaluation_report:
        return {"available": False, "matrices": {}}
    return {
        "available": True,
        "matrices": {
            m["modelKey"]: m.get("confusionMatrix")
            for m in engine.evaluation_report.get("models", [])
        },
    }


@router.get("/models/feature-importance")
def feature_importance():
    engine.load_all()
    if not engine.evaluation_report:
        return {"available": False, "features": {}}
    return {
        "available": True,
        "features": {
            m["modelKey"]: m.get("featureImportance", [])
            for m in engine.evaluation_report.get("models", [])
        },
    }