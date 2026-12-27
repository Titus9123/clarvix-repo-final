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
from backend.schemas.common import AdTechConnectionCreate, AdTechEntityCreate, AdTechMonitorCreate, AdTechPaymentWebhook, AdTechPublicIntake, AdTechReviewUpdate, ServiceRequestCreate, ServiceType
from backend.services.adtech_payments import AdTechPaymentService


def _encrypt_report_token(token: str) -> str | None:
    key = os.getenv("ADTECH_TOKEN_ENCRYPTION_KEY", "").strip()
    if not key:
        return None
    try:
        from cryptography.fernet import Fernet
        return Fernet(key.encode()).encrypt(token.encode()).decode()
    except Exception as exc:
        raise AppError("token_encryption_not_configured", "ADTECH_TOKEN_ENCRYPTION_KEY is invalid", 503) from exc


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
payments = AdTechPaymentService()


def _rate_limit(subject: str, limit: int, window_seconds: int) -> None:
    now = datetime.now(timezone.utc)
    key = "rl:" + hashlib.sha256(subject.encode()).hexdigest()
    conn = get_connection()
    row = conn.execute("SELECT window_started_at, request_count FROM adtech_rate_limits WHERE subject_hash = ?", (key,)).fetchone()
    if row and row[0] > (now - timedelta(seconds=window_seconds)).isoformat():
        if row[1] >= limit:
            conn.close()
            raise AppError("rate_limit_exceeded", "Too many requests", 429)
        conn.execute("UPDATE adtech_rate_limits SET request_count = request_count + 1 WHERE subject_hash = ?", (key,))
    else:
        conn.execute("INSERT OR REPLACE INTO adtech_rate_limits VALUES (?, ?, 1)", (key, now.isoformat()))
    conn.commit(); conn.close()


def _audit(action: str, target: str | None, result: str, request: Request | None = None) -> None:
    from uuid import uuid4
    conn = get_connection()
    conn.execute("INSERT INTO adtech_admin_audit (id, actor, action, target, result, client_ip, created_at) VALUES (?, 'operator', ?, ?, ?, ?, ?)",
                 (str(uuid4()), action, target, result, request.client.host if request and request.client else None, datetime.now(timezone.utc).isoformat()))
    conn.commit(); conn.close()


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
    conn.execute("INSERT INTO adtech_public_report_tokens (token_hash, request_id, expires_at, consumed_at, created_at, token_ciphertext) VALUES (?, ?, ?, NULL, ?, ?)", (token_hash, str(service_request.id), expires_at.isoformat(), now.isoformat(), _encrypt_report_token(report_token)))
    response = {"ok": True, "scan_id": str(service_request.id), "status": "queued" if payload.plan == "public_scan" else "awaiting_payment",
                "payment_required": payload.plan != "public_scan",
                "status_url": f"/adtech/public/status/{service_request.id}",
                "report_url": f"/adtech/public/report/{service_request.id}?token={report_token}",
                "expires_at": expires_at.isoformat()}
    if idempotency_key:
        conn.execute("INSERT OR REPLACE INTO adtech_intake_idempotency VALUES (?, ?, ?, ?, ?)",
                     (key_hash, fingerprint, json.dumps(response), now.isoformat(), expires_at.isoformat()))
    conn.commit()
    conn.close()
    if payload.plan == "public_scan":
        adtech_scheduler.enqueue_now(service_request.id)
    else:
        # Paid plans: create the real iCount checkout now; execution stays blocked until the authenticated IPN.
        conn = get_connection()
        conn.execute("UPDATE adtech_public_report_tokens SET expires_at = ? WHERE request_id = ?", ((now + timedelta(days=30)).isoformat(), str(service_request.id)))
        conn.commit(); conn.close()
        response["expires_at"] = (now + timedelta(days=30)).isoformat()
        try:
            payment = payments.create(service_request.id, payload.plan)
            response["payment"] = {k: payment[k] for k in ("payment_id", "status", "checkout_url", "amount_minor", "currency")}
        except AppError as exc:
            response["payment"] = {"status": "unavailable", "error": exc.code}
    return response


@public_router.post("/public/payments", status_code=status.HTTP_201_CREATED)
def create_payment(payload: dict) -> dict:
    """Create a provider-backed payment intent; pending payments are never treated as paid."""
    try:
        request_id = UUID(str(payload["scan_id"]))
        plan = str(payload["plan"])
    except (KeyError, ValueError) as exc:
        raise AppError("invalid_payment_request", "scan_id and plan are required", 422) from exc
    currency = payload.get("currency")
    kind = "renewal" if payload.get("renewal") is True else "initial"
    return payments.create(request_id, plan, str(currency) if currency else None, kind)


@public_router.post("/public/payments/webhook")
def payment_webhook(payload: AdTechPaymentWebhook) -> dict:
    _rate_limit("webhook", 120, 60)
    result = payments.apply_webhook(payload.payment_id, payload.provider_payment_id, payload.status, payload.amount_minor, payload.currency, payload.signature, payload.plan)
    if result["activated"]:
        adtech_scheduler.enqueue_now(UUID(result["request_id"]))
    return result


async def _ipn_data(request: Request) -> dict:
    data: dict = {}
    if request.method == "POST":
        raw = await request.body()
        if len(raw) > 32768:
            raise AppError("payload_too_large", "Payload too large", 413)
        ctype = request.headers.get("content-type", "")
        try:
            if ctype.startswith("application/json"):
                parsed = json.loads(raw.decode() or "{}")
                if isinstance(parsed, dict):
                    data.update({k: v for k, v in parsed.items() if isinstance(v, (str, int, float))})
            else:
                from urllib.parse import parse_qs
                data.update({k: v[0] for k, v in parse_qs(raw.decode(errors="replace")).items() if v})
        except Exception:
            pass
    return data


@public_router.api_route("/public/payments/icount/ipn", methods=["GET", "POST"])
async def icount_ipn(request: Request) -> dict:
    """iCount IPN. Only this authenticated callback can mark a payment paid."""
    _rate_limit("ipn:" + (request.client.host if request.client else "unknown"), 60, 60)
    data = await _ipn_data(request)
    q = request.query_params
    result = payments.apply_icount_ipn(str(q.get("pid") or ""), str(q.get("sig") or ""), data)
    if result.get("activated"):
        adtech_scheduler.enqueue_now(UUID(result["request_id"]))
    return {"status": True, "payment_status": result["status"], "duplicate": result.get("duplicate", False)}


@public_router.get("/public/payments/return/{payment_id}")
def payment_return(payment_id: UUID) -> dict:
    """Browser return URL: informational only. It never marks a payment as paid."""
    payment = payments.get(payment_id)
    return {"payment_id": payment["payment_id"], "status": payment["status"], "note": "Payment is confirmed only by the authenticated iCount callback."}


@public_router.get("/public/payments/{payment_id}")
def payment_status(payment_id: UUID) -> dict:
    return payments.get(payment_id)


@public_router.get("/public/status/{request_id}")
def public_status(request_id: UUID) -> dict:
    request = request_repo.get(request_id)
    if request.service_type != ServiceType.ADTECH_CONTROL_TOWER:
        return {"status": "not_found"}
    runs = adtech_control_tower.run_repo.list_for_request(request_id)
    latest = runs[-1] if runs else None
    return {"scan_id": str(request_id), "status": latest.run_status.value if latest else "queued", "report_ready": bool(latest and latest.run_status.value == "approved"), "review_required": False}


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


@router.post("/scheduler/dead-letter/{schedule_id}/retry")
def retry_dead_letter(schedule_id: UUID, request: Request) -> dict:
    try:
        result = adtech_scheduler.retry_dead_letter(str(schedule_id))
    except AppError as exc:
        _audit("dead_letter_retry", str(schedule_id), exc.code, request)
        raise
    _audit("dead_letter_retry", str(schedule_id), "ok", request)
    return result


@router.get("/requests/{request_id}/subscription")
def subscription(request_id: UUID) -> dict:
    return payments.subscription(request_id)


@router.post("/requests/{request_id}/subscription/cancel")
def cancel_subscription(request_id: UUID, request: Request, at_period_end: bool = Query(default=False)) -> dict:
    result = payments.cancel(request_id, at_period_end)
    _audit("subscription_cancel", str(request_id), "ok", request)
    return result


@router.post("/requests/{request_id}/subscription/renewal-checkout")
def renewal_checkout(request_id: UUID, request: Request) -> dict:
    sub = payments.subscription(request_id)
    result = payments.create(request_id, sub["plan"], sub["currency"], "renewal")
    _audit("renewal_checkout", str(request_id), result["status"], request)
    return result


@router.get("/requests/{request_id}/deliveries")
def deliveries(request_id: UUID) -> list[dict]:
    conn = get_connection()
    rows = conn.execute("SELECT id, channel, kind, status, attempts, last_error, created_at, accepted_at, delivered_at, provider_ref FROM adtech_delivery_events WHERE request_id=? ORDER BY created_at", (str(request_id),)).fetchall()
    conn.close()
    keys = ("id", "channel", "kind", "status", "attempts", "last_error", "created_at", "accepted_at", "delivered_at", "provider_ref")
    return [dict(zip(keys, r)) for r in rows]


@router.post("/deliveries/{event_id}/retry")
def retry_delivery_event(event_id: UUID, request: Request) -> dict:
    from backend.services.adtech_delivery import retry_delivery
    result = retry_delivery(str(event_id))
    _audit("delivery_retry", str(event_id), result["status"], request)
    return result


@router.post("/deliveries/{event_id}/outcome")
def delivery_outcome(event_id: UUID, payload: dict, request: Request) -> dict:
    from backend.services.adtech_delivery import mark_delivery_outcome
    try:
        result = mark_delivery_outcome(str(event_id), str(payload.get("outcome", "")), payload.get("detail"))
    except ValueError as exc:
        raise AppError("invalid_outcome", "outcome must be delivered or bounced", 422) from exc
    _audit("delivery_outcome", str(event_id), result["status"], request)
    return result


@router.get("/audit")
def audit_log(limit: int = Query(default=50, ge=1, le=500)) -> list[dict]:
    conn = get_connection()
    rows = conn.execute("SELECT actor, action, target, result, client_ip, created_at FROM adtech_admin_audit ORDER BY created_at DESC LIMIT ?", (limit,)).fetchall()
    conn.close()
    return [dict(zip(("actor", "action", "target", "result", "client_ip", "created_at"), r)) for r in rows]
