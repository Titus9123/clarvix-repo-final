import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Query, Response, status

from backend.api.deps import adtech_control_tower, adtech_oauth, adtech_scheduler, request_repo
from backend.core.errors import AppError
from backend.db.database import get_connection
from backend.schemas.common import AdTechConnectionCreate, AdTechEntityCreate, AdTechMonitorCreate, AdTechPublicIntake, AdTechReviewUpdate, ServiceRequestCreate, ServiceType


def require_adtech_operator(authorization: str | None = Header(default=None)) -> None:
    expected = os.getenv("ADTECH_ADMIN_API_KEY", "").strip()
    if not expected:
        raise AppError("operator_auth_not_configured", "AdTower operator authentication is not configured", 503)
    supplied = authorization or ""
    if supplied.lower().startswith("bearer "):
        supplied = supplied[7:].strip()
    if not supplied or not hmac.compare_digest(supplied, expected):
        raise AppError("operator_unauthorized", "AdTower operator authentication required", 401)


router = APIRouter(prefix="/adtech", tags=["adtech-control-tower"], dependencies=[Depends(require_adtech_operator)])
public_router = APIRouter(prefix="/adtech", tags=["adtech-public"])


@public_router.post("/public/intake", status_code=status.HTTP_202_ACCEPTED)
def public_intake(payload: AdTechPublicIntake) -> dict:
    report_token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(report_token.encode()).hexdigest()
    request = request_repo.create(ServiceRequestCreate(service_type=ServiceType.ADTECH_CONTROL_TOWER, client_name=payload.name, website_url=payload.website, business_description="Public AdTower intake", revenue_model=payload.plan, main_concern=payload.notes or "Verify attribution and conversion paths", input_payload={"client_sites": [str(payload.website)], "email": payload.email, "lang": payload.lang, "source": "landing", "public_report_token_hash": token_hash}))
    now = datetime.now(timezone.utc)
    conn = get_connection()
    conn.execute("INSERT INTO adtech_public_report_tokens VALUES (?, ?, ?, NULL, ?)", (token_hash, str(request.id), (now + timedelta(hours=24)).isoformat(), now.isoformat()))
    conn.commit(); conn.close()
    adtech_scheduler.enqueue_now(request.id)
    # The request is accepted before the worker runs. The durable scheduler executes it asynchronously.
    return {"ok": True, "scan_id": str(request.id), "status": "queued", "status_url": f"/adtech/public/status/{request.id}", "report_url": f"/adtech/public/report/{request.id}?token={report_token}"}


@public_router.get("/public/status/{request_id}")
def public_status(request_id: UUID) -> dict:
    request = request_repo.get(request_id)
    if request.service_type != ServiceType.ADTECH_CONTROL_TOWER:
        return {"status": "not_found"}
    runs = adtech_control_tower.run_repo.list_for_request(request_id)
    latest = runs[-1] if runs else None
    return {"scan_id": str(request_id), "status": latest.run_status.value if latest else "queued", "report_ready": bool(latest and latest.run_status.value == "needs_review"), "review_required": True}


@public_router.get("/public/report/{request_id}", response_class=Response)
def public_report(request_id: UUID, token: str = "") -> Response:
    """Deliver a report through the random capability returned by intake."""
    request = request_repo.get(request_id)
    if request.service_type != ServiceType.ADTECH_CONTROL_TOWER:
        raise AppError("report_not_found", "Report not found", 404)
    if len(token) < 20 or len(token) > 256:
        raise AppError("report_not_found", "Report not found", 404)
    expected_hash = str(request.input_payload.get("public_report_token_hash", ""))
    supplied_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    if not expected_hash or not hmac.compare_digest(supplied_hash, expected_hash):
        raise AppError("report_not_found", "Report not found", 404)
    pdf = adtech_control_tower.latest_report_pdf(request_id)
    conn = get_connection()
    consumed = conn.execute("UPDATE adtech_public_report_tokens SET consumed_at = ? WHERE token_hash = ? AND request_id = ? AND consumed_at IS NULL AND expires_at > ?", (datetime.now(timezone.utc).isoformat(), supplied_hash, str(request_id), datetime.now(timezone.utc).isoformat())).rowcount
    conn.commit(); conn.close()
    if not consumed:
        raise AppError("report_not_found", "Report not found", 404)
    return Response(content=pdf, media_type="application/pdf", headers={"Content-Disposition": "inline; filename=adtower-report.pdf"})


@router.post("/requests/{request_id}/execute")
def execute(request_id: UUID) -> dict:
    return adtech_control_tower.execute_for_request(request_id).model_dump(mode="json")


@router.post("/requests/{request_id}/connections")
def register_connection(request_id: UUID, payload: AdTechConnectionCreate) -> dict:
    return adtech_control_tower.register_connection(request_id, payload.provider, payload.external_account_ref, payload.secret_ref)


@router.get("/requests/{request_id}/connections")
def list_connections(request_id: UUID) -> list[dict]:
    return adtech_control_tower.list_connections(request_id)


@router.post("/requests/{request_id}/entities")
def entity(request_id: UUID, payload: AdTechEntityCreate) -> dict:
    return adtech_control_tower.upsert_entity(request_id, payload.entity_type, payload.name, payload.parent_id, payload.metadata)


@router.get("/requests/{request_id}/entities")
def entities(request_id: UUID) -> list[dict]:
    return adtech_control_tower.list_entities(request_id)


@router.post("/requests/{request_id}/schedule")
def schedule(request_id: UUID, payload: AdTechMonitorCreate | None = None) -> dict:
    return adtech_scheduler.schedule(request_id, (payload or AdTechMonitorCreate()).cadence)


@router.get("/requests/{request_id}/schedule")
def get_schedule(request_id: UUID) -> dict:
    return adtech_scheduler.get(request_id)


@router.delete("/requests/{request_id}/schedule")
def pause_schedule(request_id: UUID) -> dict:
    return adtech_scheduler.pause(request_id)


@router.post("/scheduler/tick")
def scheduler_tick(limit: int = Query(default=10, ge=1, le=50)) -> dict:
    return {"processed": adtech_scheduler.run_due(limit)}


@router.get("/requests/{request_id}/oauth/{provider}/start")
def oauth_start(request_id: UUID, provider: str, redirect_uri: str | None = None) -> dict:
    return adtech_oauth.start(request_id, provider, redirect_uri)


@public_router.get("/oauth/callback")
def oauth_callback(code: str, state: str) -> dict:
    return adtech_oauth.callback(code, state)


@router.post("/requests/{request_id}/monitor")
def monitor(request_id: UUID, payload: AdTechMonitorCreate | None = None) -> dict:
    return adtech_control_tower.monitor_now(request_id, (payload or AdTechMonitorCreate()).cadence)


@router.get("/requests/{request_id}/history")
def history(request_id: UUID) -> list[dict]:
    return adtech_control_tower.history(request_id)


@router.get("/requests/{request_id}/alerts")
def alerts(request_id: UUID) -> list[dict]:
    return adtech_control_tower.list_alerts(request_id)


@router.get("/requests/{request_id}/reviews")
def reviews(request_id: UUID) -> list[dict]:
    return adtech_control_tower.list_reviews(request_id)


@router.patch("/requests/{request_id}/reviews/{review_id}")
def update_review(request_id: UUID, review_id: UUID, payload: AdTechReviewUpdate) -> dict:
    return adtech_control_tower.update_review(request_id, review_id, payload.status, payload.assigned_to, payload.comment)


@router.get("/requests/{request_id}/report.pdf", response_class=Response)
def report_pdf(request_id: UUID) -> Response:
    pdf = adtech_control_tower.latest_report_pdf(request_id)
    return Response(content=pdf, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=adtower-report.pdf"})
