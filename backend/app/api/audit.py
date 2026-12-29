# AgentShield - Security Audit and Evaluation API

import json

from pathlib import Path

from fastapi import APIRouter, Query, HTTPException

from app.database.audit_logger import get_security_events


router = APIRouter(
    prefix="/api",
    tags=["AgentShield API"]
)


# ==========================================
# AUDIT EVENTS
# ==========================================

@router.get("/audit/events")
def read_security_events(
    limit: int = Query(default=50, ge=1, le=500)
):
    try:
        events = get_security_events(limit=limit)

        return {
            "total": len(events),
            "events": events
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve security events"
        )


# ==========================================
# EVALUATION REPORT
# ==========================================

@router.get("/evaluation/report")
def read_evaluation_report():

    backend_dir = Path(__file__).resolve().parents[2]

    report_path = (
        backend_dir /
        "reports" /
        "baseline_vs_protected.json"
    )

    if not report_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Evaluation report not found. Run evaluate_security.py first."
        )

    try:
        with report_path.open("r", encoding="utf-8") as file:
            report = json.load(file)

        return report

    except json.JSONDecodeError:
        raise HTTPException(
            status_code=500,
            detail="Evaluation report contains invalid JSON"
        )

    except OSError:
        raise HTTPException(
            status_code=500,
            detail="Unable to read evaluation report"
        )