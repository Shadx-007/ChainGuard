from datetime import datetime, timezone
from typing import Any
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(tags=["workspace"])

EXPERIMENTS: list[dict[str, Any]] = []
REPORTS: dict[str, dict[str, Any]] = {}
INVESTIGATIONS: list[dict[str, Any]] = []
AUDIT_LOGS: list[dict[str, Any]] = []


class ExperimentIn(BaseModel):
    name: str
    model_key: str
    feature_set: str
    split_strategy: str = "Random split"


class ReportIn(BaseModel):
    title: str
    report_type: str
    subject: str
    payload: dict[str, Any]


@router.get("/experiments")
def list_experiments():
    return EXPERIMENTS


@router.post("/experiments")
def create_experiment(body: ExperimentIn):
    item = {"id": f"exp_{len(EXPERIMENTS)+1}", **body.model_dump(), "createdAt": datetime.now(timezone.utc).isoformat()}
    EXPERIMENTS.append(item)
    return item


@router.get("/reports/{report_id}")
def get_report(report_id: str):
    if report_id not in REPORTS:
        raise HTTPException(status_code=404, detail="Report not found.")
    return REPORTS[report_id]


@router.post("/reports/export")
def export_report(body: ReportIn):
    rid = f"rep_{len(REPORTS)+1}"
    item = {"id": rid, **body.model_dump(), "createdAt": datetime.now(timezone.utc).isoformat()}
    REPORTS[rid] = item
    return item


@router.get("/investigations")
def list_investigations():
    return INVESTIGATIONS


@router.get("/audit-logs")
def list_audit_logs():
    return AUDIT_LOGS