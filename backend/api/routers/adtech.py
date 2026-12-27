import hashlib
import hmac
import json
import os
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Query, Request, Response, status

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
def public_intake(
    payload: AdTechPublicIntake,
    request: Request,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
) -> dict:
    """Accept a public scan exactly once per idempotency key and subject window."""
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(hours=24)
    client_ip = request.client.host if request and request.client else "unknown"
    subject = hashlib.sha256(f"{client_ip}|{payload.email.lower()}".encode()).hexdigest()
    fingerprint = hashlib.sha256(payload.model_dump_json().encode()).hexdigest()
    conn = get_connection()
    key_hash = ""

    if idempotency_key:
        key_hash = hashlib.sha256(idempotency_key.strip().encode()).hexdigest()
        cached = conn.execute(
            "SELECT fingerprint, response_json, expires_at FROM adtech_intake_idempotency WHERE key_hash = ?",
            (key_hash,),
        ).fetchone()
        if cached and cached[2] > now.isoformat():
            if cached[0] != fingerprint:
                conn.close()
                raise AppError("idempotency_conflict", "Idempotency-Key was already used with different data", 409)
            conn.close()
            return json.loads(cached[1])

    window_start = now - timedelta(minutes=15)
    row = conn.execute("SELECT window_started_at, request_count FROM adtech_rate_limits WHERE subject_hash = ?", (subject,)).fetchone()
    if row and row[0] > window_start.isoformat() and row[1] >= 5:
        conn.close()
        raise AppError("rate_limit_exceeded", "Too many scan requests. Please try again later.", 429)
    if row and row[0] > window_start.isoformat():
        conn.execute("UPDATE adtech_rate_limits SET request_count = request_count + 1 WHERE subject_hash = ?", (subject,))
    else:
        conn.execute("INSERT OR REPLACE INTO adtech_rate_limits VALUES (?, ?, 1)", (subject, now.isoformat()))
    conn.commit()
    conn.close()

    report_token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(report_token.encode()).hexdigest()
    service_request = request_repo.create(ServiceRequestCreate(
        service_type=ServiceType.ADTECH_CONTROL_TOWER,
        client_name=payload.name,
        website_url=payload.website,
        business_description="Public AdTower intake",
        revenue_model=payload.plan,
        main_concern=payload.notes or "Verify attribution and conversion paths",
        input_payload={"client_sites": [str(payload.website)], "email": payload.email, "lang": payload.lang,
                       "source": "landing", "public_report_token_hash": token_hash, "expires_at": expires_at.isoformat()},
    ))
    conn = get_connection()
    conn.execute("INSERT INTO adtech_public_report_tokens VALUES (?, ?, ?, NULL, ?)", (token_hash, str(service_request.id), expires_at.isoformat(), now.isoformat()))
    response = {"ok": True, "scan_id": str(service_request.id), "status": "queued",
                "status_url": f"/adtech/public/status/{service_request.id}",
                "report_url": f"/adtech/public/report/{service_request.id}?token={report_token}",
                "expires_at": expires_at.isoformat()}
    if idempotency_key:
        conn.execute("INSERT OR REPLACE INTO adtech_intake_idempotency VALUES (?, ?, ?, ?, ?)",
                     (key_hash, fingerprint, json.dumps(response), now.isoformat(), expires_at.isoformat()))
    conn.commit()
    conn.close()
    adtech_scheduler.enqueue_now(service_request.id)
    return response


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
    token_row = conn.execute("SELECT expires_at FROM adtech_public_report_tokens WHERE token_hash = ? AND request_id = ?", (supplied_hash, str(request_id))).fetchone()
    conn.close()
    if not token_row or token_row[0] <= datetime.now(timezone.utc).isoformat():
        raise AppError("report_not_found", "Report not found", 404)
    return Response(content=pdf, media_type="application/pdf", headers={
        "Content-Disposition": "inline; filename=adtower-report.pdf",
        "X-Report-Expires-At": token_row[0],
        "Cache-Control": "private, max-age=300",
    })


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
