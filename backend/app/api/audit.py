# AgentShield - Security Audit API

from fastapi import APIRouter, Query, HTTPException

from app.database.audit_logger import get_security_events

router = APIRouter(
    prefix="/api/audit",
    tags=["Security Audit"]
)


@router.get("/events")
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