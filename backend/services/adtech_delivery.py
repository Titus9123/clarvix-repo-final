from __future__ import annotations

import hashlib
import json
import os
import smtplib
import ssl
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from email.utils import make_msgid
from uuid import UUID, uuid4

from backend.db.database import get_connection
from backend.db.repositories import now_iso

MAX_DELIVERY_ATTEMPTS = 5
CONTROLLED_RECIPIENTS = {"contact@clarvix.net", "cmck0he8@mail.grokbot.com"}

TEMPLATES = {
    "report": {
        "en": ("Your Clarvix AdWatch report", "Your AdWatch report is ready:\n\n{link}\n\nThis link expires automatically."),
        "es": ("Tu informe de Clarvix AdWatch", "Tu informe de AdWatch esta listo:\n\n{link}\n\nEste enlace caduca automaticamente."),
        "he": ("Your Clarvix AdWatch report", "Your AdWatch report is ready:\n\n{link}\n\nThis link expires automatically."),
    },
    "alert": {
        "en": ("Clarvix AdWatch: {count} monitoring alert(s)", "AdWatch monitoring detected changes for request {request_id}:\n\n{body}\n"),
        "es": ("Clarvix AdWatch: {count} alerta(s) de monitoreo", "El monitoreo de AdWatch detecto cambios para la solicitud {request_id}:\n\n{body}\n"),
        "he": ("Clarvix AdWatch: {count} monitoring alert(s)", "AdWatch monitoring detected changes for request {request_id}:\n\n{body}\n"),
    },
}


def _hash_destination(destination: str) -> str:
    return hashlib.sha256(destination.strip().lower().encode()).hexdigest()[:32]


def _allowed(destination: str) -> bool:
    if os.getenv("ADTECH_SMTP_ALLOW_EXTERNAL", "0") == "1":
        return True
    allow = {x.strip().lower() for x in os.getenv("ADTECH_SMTP_ALLOWED_RECIPIENTS", "").split(",") if x.strip()}
    return destination in (allow or CONTROLLED_RECIPIENTS)


def smtp_configured() -> bool:
    return bool(os.getenv("ADTECH_SMTP_HOST", "").strip() and os.getenv("ADTECH_SMTP_FROM", "").strip())


def _report_link(request_id: str) -> str | None:
    key = os.getenv("ADTECH_TOKEN_ENCRYPTION_KEY", "").strip()
    if not key:
        return None
    try:
        from cryptography.fernet import Fernet
        conn = get_connection()
        row = conn.execute(
            "SELECT token_ciphertext FROM adtech_public_report_tokens WHERE request_id=? AND expires_at > ? ORDER BY created_at DESC LIMIT 1",
            (request_id, now_iso()),
        ).fetchone()
        conn.close()
        if not row or not row[0]:
            return None
        token = Fernet(key.encode()).decrypt(row[0].encode()).decode()
        base = os.getenv("ADTECH_PUBLIC_BASE_URL", "https://api.clarvix.net").rstrip("/")
        return f"{base}/adtech/public/report/{request_id}?token={token}"
    except Exception:
        return None


def _smtp_send(destination: str, subject: str, body: str) -> str:
    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = os.getenv("ADTECH_SMTP_FROM", "").strip()
    message["To"] = destination
    message_id = make_msgid(domain="clarvix.net")
    message["Message-ID"] = message_id
    message.set_content(body)
    host = os.getenv("ADTECH_SMTP_HOST", "").strip()
    port = int(os.getenv("ADTECH_SMTP_PORT", "465"))
    username = os.getenv("ADTECH_SMTP_USERNAME", "").strip()
    password = os.getenv("ADTECH_SMTP_PASSWORD", "")
    context = ssl.create_default_context()
    if os.getenv("ADTECH_SMTP_SSL", "1" if port == 465 else "0") == "1":
        client = smtplib.SMTP_SSL(host, port, timeout=20, context=context)
    else:
        client = smtplib.SMTP(host, port, timeout=20)
    with client:
        if not isinstance(client, smtplib.SMTP_SSL) and os.getenv("ADTECH_SMTP_STARTTLS", "1") == "1":
            client.starttls(context=context)
        if username:
            client.login(username, password)
        refused = client.send_message(message)
        if refused:
            raise smtplib.SMTPRecipientsRefused(refused)
    return message_id


def _classify(exc: Exception) -> tuple[str, str]:
    """Return (status, error_code). Permanent failures are never retried."""
    if isinstance(exc, (smtplib.SMTPRecipientsRefused, smtplib.SMTPSenderRefused)):
        return "failed", "smtp_recipient_or_sender_rejected_permanent"
    if isinstance(exc, smtplib.SMTPAuthenticationError):
        return "retryable", "smtp_auth_failed"
    if isinstance(exc, smtplib.SMTPResponseException):
        if 500 <= int(exc.smtp_code) < 600:
            return "failed", f"smtp_{exc.smtp_code}_permanent"
        return "retryable", f"smtp_{exc.smtp_code}_transient"
    return "retryable", "smtp_transient_error"


def _backoff(attempts: int) -> str:
    return (datetime.now(timezone.utc) + timedelta(minutes=min(240, 5 * (2 ** max(0, attempts - 1))))).isoformat()


def queue_delivery(request_id: str, kind: str, destination: str, dedupe_key: str, alert_ids: list[str] | None = None) -> str:
    conn = get_connection()
    row = conn.execute("SELECT id FROM adtech_delivery_events WHERE dedupe_key = ?", (dedupe_key,)).fetchone()
    if row:
        conn.close()
        return row[0]
    event_id = str(uuid4())
    now = now_iso()
    conn.execute(
        """INSERT INTO adtech_delivery_events (id, request_id, channel, destination_hash, status, attempts, last_error, created_at, updated_at, kind, dedupe_key, next_attempt_at, alert_ids)
           VALUES (?, ?, 'email', ?, 'queued', 0, NULL, ?, ?, ?, ?, ?, ?)""",
        (event_id, request_id, _hash_destination(destination), now, now, kind, dedupe_key, now, json.dumps(alert_ids or [])),
    )
    conn.commit(); conn.close()
    return event_id


def _attempt(event_id: str) -> dict:
    conn = get_connection()
    ev = conn.execute("SELECT id, request_id, status, attempts, kind, alert_ids FROM adtech_delivery_events WHERE id = ?", (event_id,)).fetchone()
    if not ev or ev[2] in {"accepted", "delivered", "failed", "bounced", "dead_letter", "skipped"}:
        conn.close()
        return {"id": event_id, "status": ev[2] if ev else "not_found"}
    req = conn.execute("SELECT input_payload FROM service_requests WHERE id = ?", (ev[1],)).fetchone()
    conn.close()
    payload = json.loads(req[0]) if req else {}
    lang = str(payload.get("lang", "en")).lower()
    lang = lang if lang in {"en", "es", "he"} else "en"
    kind = ev[4] or "report"
    attempts = int(ev[3]) + 1
    status, error, provider_ref = "queued", None, None
    if kind == "alert":
        destination = os.getenv("ADTECH_ALERT_EMAIL", "contact@clarvix.net").strip().lower()
    else:
        destination = str(payload.get("email", "")).strip().lower()
    if not destination:
        status, error = "failed", "recipient_missing"
    elif not _allowed(destination):
        status, error = "skipped", "recipient_not_in_controlled_allowlist"
    elif not smtp_configured():
        status, error = "pending_configuration", "smtp_not_configured"
    else:
        body_link = None
        if kind == "report":
            body_link = _report_link(ev[1])
            if not body_link:
                status, error = "retryable", "token_encryption_or_report_link_unavailable"
        if status == "queued":
            subject_t, body_t = TEMPLATES[kind][lang]
            if kind == "report":
                subject, body = subject_t, body_t.format(link=body_link)
            else:
                ids = json.loads(ev[5] or "[]")
                conn = get_connection()
                rows = conn.execute(
                    f"SELECT severity, title, evidence, occurrences FROM adtech_alerts WHERE id IN ({','.join('?' * len(ids))})", ids
                ).fetchall() if ids else []
                conn.close()
                text = "\n".join(f"- [{r[0]}] {r[1]} (seen {r[3]}x): {r[2]}" for r in rows)
                subject = subject_t.format(count=len(rows))
                body = body_t.format(request_id=ev[1], body=text)
            try:
                provider_ref = _smtp_send(destination, subject, body)
                # SMTP acceptance is recorded as "accepted", never as "delivered".
                status = "accepted"
            except Exception as exc:
                status, error = _classify(exc)
    if status == "retryable" and attempts >= MAX_DELIVERY_ATTEMPTS:
        status = "dead_letter"
    now = now_iso()
    conn = get_connection()
    conn.execute(
        "UPDATE adtech_delivery_events SET status=?, attempts=?, last_error=?, updated_at=?, next_attempt_at=?, accepted_at=COALESCE(?, accepted_at), provider_ref=COALESCE(?, provider_ref), destination_hash=? WHERE id=?",
        (status, attempts, error, now, _backoff(attempts) if status == "retryable" else None, now if status == "accepted" else None, provider_ref, _hash_destination(destination or ""), event_id),
    )
    if kind == "alert":
        ids = json.loads(ev[5] or "[]")
        if ids:
            conn.execute(
                f"UPDATE adtech_alerts SET delivery_status=? WHERE id IN ({','.join('?' * len(ids))})", [status, *ids]
            )
    conn.commit(); conn.close()
    return {"id": event_id, "channel": "email", "kind": kind, "status": status, "error": error, "attempts": attempts}


def deliver_report(request_id: UUID) -> dict:
    """Queue (once) and attempt email delivery of a completed report. Evidence lives in adtech_delivery_events."""
    request_id_text = str(request_id)
    conn = get_connection()
    row = conn.execute("SELECT id FROM service_requests WHERE id=?", (request_id_text,)).fetchone()
    latest = conn.execute("SELECT run_id FROM reports WHERE request_id=? ORDER BY created_at DESC LIMIT 1", (request_id_text,)).fetchone()
    conn.close()
    if not row:
        return {"status": "not_found"}
    dedupe = f"report:{request_id_text}:{latest[0] if latest else 'latest'}"
    event_id = queue_delivery(request_id_text, "report", "", dedupe)
    return _attempt(event_id)


def process_outbox(limit: int = 20) -> list[dict]:
    now = now_iso()
    conn = get_connection()
    rows = conn.execute(
        "SELECT id FROM adtech_delivery_events WHERE status IN ('queued', 'retryable') AND (next_attempt_at IS NULL OR next_attempt_at <= ?) ORDER BY created_at LIMIT ?",
        (now, limit),
    ).fetchall()
    conn.close()
    return [_attempt(r[0]) for r in rows]


def retry_delivery(event_id: str) -> dict:
    """Manual recovery of a failed/dead-letter delivery."""
    conn = get_connection()
    changed = conn.execute(
        "UPDATE adtech_delivery_events SET status='queued', attempts=0, next_attempt_at=NULL, updated_at=? WHERE id=? AND status IN ('dead_letter', 'failed', 'pending_configuration', 'retryable', 'skipped')",
        (now_iso(), event_id),
    ).rowcount
    conn.commit(); conn.close()
    if not changed:
        return {"id": event_id, "status": "not_retryable"}
    return _attempt(event_id)


def mark_delivery_outcome(event_id: str, outcome: str, detail: str | None = None) -> dict:
    """Record verified post-acceptance outcomes (delivered / bounced) from mailbox evidence."""
    if outcome not in {"delivered", "bounced"}:
        raise ValueError("outcome must be delivered or bounced")
    now = now_iso()
    conn = get_connection()
    conn.execute(
        "UPDATE adtech_delivery_events SET status=?, updated_at=?, delivered_at=CASE WHEN ?='delivered' THEN ? ELSE delivered_at END, last_error=COALESCE(?, last_error) WHERE id=? AND status IN ('accepted','delivered')",
        (outcome, now, outcome, now, detail, event_id),
    )
    row = conn.execute("SELECT kind, alert_ids, status FROM adtech_delivery_events WHERE id=?", (event_id,)).fetchone()
    if row and row[0] == "alert" and outcome == "delivered":
        ids = json.loads(row[1] or "[]")
        if ids:
            conn.execute(f"UPDATE adtech_alerts SET delivered_at=?, delivery_status='delivered' WHERE id IN ({','.join('?' * len(ids))})", [now, *ids])
    conn.commit(); conn.close()
    return {"id": event_id, "status": row[2] if row else "not_found"}
