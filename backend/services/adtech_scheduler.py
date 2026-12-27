from __future__ import annotations

import json
import os
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

from backend.core.errors import AppError
from backend.db.database import get_connection
from backend.db.repositories import ServiceRequestRepository, now_iso
from backend.schemas.common import ServiceType
from backend.services.adtech_control_tower import AdTechControlTowerService
from backend.services.adtech_alerts import evaluate, previous_snapshot
from backend.services.adtech_delivery import process_outbox

CADENCES = {"daily", "weekly", "monthly"}
PLAN_CADENCE = {"public_scan": "daily", "verify_lite": "daily", "monitor": "weekly", "control_tower": "daily"}


def _next_due(cadence: str, now: datetime) -> datetime:
    if cadence == "daily":
        return now + timedelta(days=1)
    if cadence == "weekly":
        return now + timedelta(days=7)
    if cadence == "monthly":
        return now + timedelta(days=30)
    raise AppError("invalid_cadence", "Cadence must be daily, weekly, or monthly", 422)


class AdTechSchedulerService:
    def __init__(self, request_repo: ServiceRequestRepository, control_tower: AdTechControlTowerService) -> None:
        self.request_repo = request_repo
        self.control_tower = control_tower

    def schedule(self, request_id: UUID, cadence: str) -> dict:
        if cadence not in CADENCES:
            raise AppError("invalid_cadence", "Cadence must be daily, weekly, or monthly", 422)
        request = self.request_repo.get(request_id)
        if request.service_type != ServiceType.ADTECH_CONTROL_TOWER:
            raise AppError("service_type_mismatch", "Request is not an AdTech Control Tower request", 400)
        self._require_activation(request_id, request)
        now = datetime.now(timezone.utc)
        conn = get_connection()
        row = conn.execute("SELECT id, created_at FROM adtech_schedules WHERE request_id = ?", (str(request_id),)).fetchone()
        schedule_id = row[0] if row else str(uuid4())
        if row:
            conn.execute("UPDATE adtech_schedules SET cadence = ?, next_run_at = ?, status = 'active', updated_at = ? WHERE request_id = ?", (cadence, _next_due(cadence, now).isoformat(), now_iso(), str(request_id)))
        else:
            conn.execute("INSERT INTO adtech_schedules (id, request_id, cadence, next_run_at, last_run_at, status, lease_until, created_at, updated_at, attempts, max_attempts, last_error) VALUES (?, ?, ?, ?, NULL, 'active', NULL, ?, ?, 0, 3, NULL)", (schedule_id, str(request_id), cadence, _next_due(cadence, now).isoformat(), now_iso(), now_iso()))
        conn.commit(); conn.close()
        return self.get(request_id)

    def enqueue_now(self, request_id: UUID) -> dict:
        request = self.request_repo.get(request_id)
        if request.service_type != ServiceType.ADTECH_CONTROL_TOWER:
            raise AppError("service_type_mismatch", "Request is not an AdTech Control Tower request", 400)
        self._require_activation(request_id, request)
        now = datetime.now(timezone.utc)
        conn = get_connection()
        row = conn.execute("SELECT id FROM adtech_schedules WHERE request_id = ?", (str(request_id),)).fetchone()
        schedule_id = row[0] if row else str(uuid4())
        if row:
            # Never reactivate a schedule that already ran or was stopped commercially.
            conn.execute("UPDATE adtech_schedules SET next_run_at = ?, status = 'active', lease_until = NULL, attempts = 0, last_error = NULL, updated_at = ? WHERE request_id = ? AND status IN ('active', 'paused') AND NOT (status = 'paused')", (now.isoformat(), now_iso(), str(request_id)))
        else:
            plan = str(request.input_payload.get("plan", "public_scan"))
            cadence = PLAN_CADENCE.get(plan, "daily")
            conn.execute("INSERT INTO adtech_schedules (id, request_id, cadence, next_run_at, last_run_at, status, lease_until, created_at, updated_at, attempts, max_attempts, last_error, started_at) VALUES (?, ?, ?, ?, NULL, 'active', NULL, ?, ?, 0, 3, NULL, ?)", (schedule_id, str(request_id), cadence, now.isoformat(), now_iso(), now_iso(), now_iso()))
        conn.commit(); conn.close()
        return self.get(request_id)

    @staticmethod
    def _require_activation(request_id: UUID, request) -> None:
        plan = str(request.input_payload.get("plan", "public_scan"))
        if plan == "public_scan":
            return
        conn = get_connection()
        paid = conn.execute(
            "SELECT 1 FROM adtech_payments WHERE request_id = ? AND plan = ? AND status = 'paid' LIMIT 1",
            (str(request_id), plan),
        ).fetchone()
        conn.close()
        if not paid:
            raise AppError("payment_required", "A confirmed payment is required before scheduling this plan", 402)

    def get(self, request_id: UUID) -> dict:
        request = self.request_repo.get(request_id)
        if request.service_type != ServiceType.ADTECH_CONTROL_TOWER:
            raise AppError("service_type_mismatch", "Request is not an AdTech Control Tower request", 400)
        conn = get_connection()
        row = conn.execute("SELECT id, request_id, cadence, next_run_at, last_run_at, status FROM adtech_schedules WHERE request_id = ?", (str(request_id),)).fetchone()
        conn.close()
        if not row:
            raise AppError("schedule_not_found", "No AdTower schedule exists for this request", 404)
        return {"id": row[0], "request_id": row[1], "cadence": row[2], "next_run_at": row[3], "last_run_at": row[4], "status": row[5]}

    def pause(self, request_id: UUID) -> dict:
        request = self.request_repo.get(request_id)
        if request.service_type != ServiceType.ADTECH_CONTROL_TOWER:
            raise AppError("service_type_mismatch", "Request is not an AdTech Control Tower request", 400)
        conn = get_connection()
        updated = conn.execute("UPDATE adtech_schedules SET status = 'paused', updated_at = ? WHERE request_id = ?", (now_iso(), str(request_id))).rowcount
        conn.commit(); conn.close()
        if not updated:
            raise AppError("schedule_not_found", "No AdTower schedule exists for this request", 404)
        return self.get(request_id)

    def purge_expired_public_records(self) -> dict:
        """Remove public scans and derived artifacts after their report window."""
        now = datetime.now(timezone.utc).isoformat()
        conn = get_connection()
        rows = conn.execute(
            """SELECT t.request_id FROM adtech_public_report_tokens t JOIN service_requests r ON r.id = t.request_id
                WHERE t.expires_at <= ? AND COALESCE(json_extract(r.input_payload, '$.plan'), 'public_scan') = 'public_scan'""",
            (now,),
        ).fetchall()
        request_ids = [row[0] for row in rows]
        # Paid/customer records: anonymise personal data 365 days after the subscription ended or was cancelled.
        cutoff = (datetime.now(timezone.utc) - timedelta(days=int(os.getenv("ADTECH_PAID_RETENTION_DAYS", "365")))).isoformat()
        for (rid,) in conn.execute("SELECT request_id FROM adtech_subscriptions WHERE status IN ('expired','cancelled') AND updated_at <= ?", (cutoff,)).fetchall():
            conn.execute("UPDATE service_requests SET client_name='anonymized', input_payload=json_set(json_remove(input_payload, '$.email'), '$.anonymized', 1) WHERE id=?", (rid,))
            conn.execute("DELETE FROM adtech_public_report_tokens WHERE request_id=?", (rid,))
        for request_id in request_ids:
            for table, column in (
                ("adtech_delivery_events", "request_id"), ("adtech_public_report_tokens", "request_id"), ("adtech_review_items", "request_id"),
                ("adtech_alerts", "request_id"), ("adtech_monitor_runs", "request_id"),
                ("adtech_schedules", "request_id"), ("adtech_connections", "request_id"),
                ("adtech_entities", "request_id"), ("reports", "request_id"),
                ("workflow_runs", "request_id"), ("service_requests", "id"),
            ):
                conn.execute(f"DELETE FROM {table} WHERE {column} = ?", (request_id,))
        conn.execute("DELETE FROM adtech_intake_idempotency WHERE expires_at <= ?", (now,))
        conn.execute("DELETE FROM adtech_rate_limits WHERE window_started_at <= ?", ((datetime.now(timezone.utc) - timedelta(minutes=15)).isoformat(),))
        conn.commit(); conn.close()
        return {"deleted_requests": len(request_ids), "request_ids": request_ids}

    def retry_dead_letter(self, schedule_id: str) -> dict:
        """Operator recovery: move a dead_letter schedule back to active and run it on the next tick."""
        now = now_iso()
        conn = get_connection()
        row = conn.execute("SELECT request_id, status FROM adtech_schedules WHERE id = ?", (schedule_id,)).fetchone()
        if not row:
            conn.close()
            raise AppError("schedule_not_found", "No AdTower schedule exists with this id", 404)
        if row[1] != "dead_letter":
            conn.close()
            raise AppError("schedule_not_dead_letter", "Only dead_letter schedules can be retried", 409)
        conn.execute("UPDATE adtech_schedules SET status='active', attempts=0, last_error=NULL, lease_until=NULL, lease_owner=NULL, next_run_at=?, updated_at=? WHERE id=?", (now, now, schedule_id))
        conn.execute("INSERT INTO adtech_schedule_attempts (id, schedule_id, request_id, due_at, owner, attempt, outcome, error, started_at, finished_at) VALUES (?, ?, ?, ?, 'operator', 0, 'manual_retry', NULL, ?, ?)", (str(uuid4()), schedule_id, row[0], now, now, now))
        conn.commit(); conn.close()
        return {"schedule_id": schedule_id, "request_id": row[0], "status": "active"}

    def expire_subscriptions(self) -> dict:
        """Mark recurring subscriptions expired once their paid period ended, and stop their schedules."""
        now = datetime.now(timezone.utc).isoformat()
        conn = get_connection()
        rows = conn.execute(
            "SELECT request_id, cancel_at_period_end FROM adtech_subscriptions WHERE status IN ('active','past_due') AND current_period_end IS NOT NULL AND current_period_end <= ?",
            (now,),
        ).fetchall()
        for request_id, cancel_at_end in rows:
            new_status = "cancelled" if cancel_at_end else "expired"
            conn.execute("UPDATE adtech_subscriptions SET status=?, cancelled_at=CASE WHEN ?='cancelled' THEN ? ELSE cancelled_at END, updated_at=? WHERE request_id=?", (new_status, new_status, now, now, request_id))
            conn.execute("UPDATE adtech_schedules SET status=?, lease_until=NULL, updated_at=? WHERE request_id=? AND status NOT IN ('dead_letter')", (new_status, now, request_id))
            conn.execute("INSERT INTO adtech_subscription_events (id, request_id, event, payment_id, detail, created_at) VALUES (?, ?, ?, NULL, 'period_end', ?)", (str(uuid4()), request_id, new_status, now))
        conn.commit(); conn.close()
        return {"expired": len(rows)}

    @staticmethod
    def heartbeat(owner: str) -> None:
        now = now_iso()
        conn = get_connection()
        conn.execute("INSERT INTO adtech_scheduler_heartbeat (owner, beat_at, started_at) VALUES (?, ?, ?) ON CONFLICT(owner) DO UPDATE SET beat_at=excluded.beat_at", (owner, now, now))
        conn.commit(); conn.close()

    def run_due(self, limit: int = 10, owner: str | None = None) -> list[dict]:
        if limit < 1 or limit > 50:
            raise AppError("invalid_limit", "Scheduler limit must be between 1 and 50", 422)
        owner = owner or f"{os.uname().nodename}:{os.getpid()}"
        self.purge_expired_public_records()
        self.expire_subscriptions()
        now = datetime.now(timezone.utc)
        lease_until = (now + timedelta(minutes=10)).isoformat()
        conn = get_connection()
        # BEGIN IMMEDIATE serialises claims across processes: a second scheduler instance
        # waits, then sees the lease and cannot claim the same due slot.
        conn.isolation_level = None
        conn.execute("BEGIN IMMEDIATE")
        rows = conn.execute(
            """SELECT s.id, s.request_id, s.cadence, s.attempts, s.max_attempts, s.next_run_at,
                      COALESCE(json_extract(r.input_payload, '$.plan'), 'public_scan') AS plan
               FROM adtech_schedules s
               JOIN service_requests r ON r.id = s.request_id
               LEFT JOIN adtech_subscriptions sub ON sub.request_id = s.request_id
               WHERE s.status = 'active' AND s.next_run_at <= ?
                 AND (s.lease_until IS NULL OR s.lease_until < ?)
                 AND (COALESCE(json_extract(r.input_payload, '$.plan'), 'public_scan') = 'public_scan'
                      OR (sub.status = 'active' AND (sub.current_period_end IS NULL OR sub.current_period_end > ?)
                          AND EXISTS (SELECT 1 FROM adtech_payments p WHERE p.request_id = s.request_id AND p.status = 'paid')))
               ORDER BY s.next_run_at LIMIT ?""",
            (now.isoformat(), now.isoformat(), now.isoformat(), limit),
        ).fetchall()
        claimed = []
        for row in rows:
            done = conn.execute(
                "SELECT 1 FROM adtech_schedule_attempts WHERE schedule_id=? AND due_at=? AND outcome='approved' LIMIT 1",
                (row[0], row[5]),
            ).fetchone()
            if done:
                # Restart safety: this due slot already completed; just advance it.
                conn.execute("UPDATE adtech_schedules SET next_run_at=?, lease_until=NULL, updated_at=? WHERE id=?", (_next_due(row[2], now).isoformat(), now_iso(), row[0]))
                continue
            changed = conn.execute("UPDATE adtech_schedules SET lease_until=?, lease_owner=?, updated_at=? WHERE id=? AND status='active' AND (lease_until IS NULL OR lease_until < ?)", (lease_until, owner, now_iso(), row[0], now.isoformat())).rowcount
            if changed:
                claimed.append(row)
                conn.execute("INSERT OR IGNORE INTO adtech_schedule_attempts (id, schedule_id, request_id, due_at, owner, attempt, outcome, started_at) VALUES (?, ?, ?, ?, ?, ?, 'running', ?)", (str(uuid4()), row[0], row[1], row[5], owner, int(row[3]) + 1, now_iso()))
        conn.execute("COMMIT")
        conn.close()
        results = []
        for schedule_id, request_id, cadence, attempts, max_attempts, due_at, plan in claimed:
            previous = previous_snapshot(request_id)
            try:
                run = self.control_tower.execute_for_request(UUID(request_id))
                report = run.run_output["report_json"]
                monitor_id = str(uuid4())
                alert_ids = evaluate(request_id, str(run.id), report, previous)
                conn = get_connection()
                conn.execute("INSERT INTO adtech_monitor_runs VALUES (?, ?, ?, ?, ?, ?)", (monitor_id, request_id, str(run.id), cadence, json.dumps(report), now_iso()))
                finished = datetime.now(timezone.utc)
                if plan == "public_scan" or plan == "verify_lite":
                    # One-shot products: complete after the first successful run.
                    conn.execute("UPDATE adtech_schedules SET status='completed', last_run_at=?, lease_until=NULL, lease_owner=NULL, attempts=0, last_error=NULL, updated_at=? WHERE id=?", (now_iso(), now_iso(), schedule_id))
                else:
                    conn.execute("UPDATE adtech_schedules SET next_run_at=?, last_run_at=?, lease_until=NULL, lease_owner=NULL, attempts=0, last_error=NULL, updated_at=? WHERE id=?", (_next_due(cadence, finished).isoformat(), now_iso(), now_iso(), schedule_id))
                conn.execute("UPDATE adtech_schedule_attempts SET outcome='approved', run_id=?, finished_at=? WHERE schedule_id=? AND due_at=? AND attempt=?", (str(run.id), now_iso(), schedule_id, due_at, int(attempts) + 1))
                conn.commit(); conn.close()
                results.append({"schedule_id": schedule_id, "request_id": request_id, "run_id": str(run.id), "monitor_id": monitor_id, "status": "approved", "alerts_notified": len(alert_ids), "delivery": "automatic"})
            except Exception as exc:
                next_attempt = attempts + 1
                terminal = next_attempt >= max_attempts
                error_code = getattr(exc, "code", "scheduler_execution_failed")
                conn = get_connection()
                conn.execute(
                    "UPDATE adtech_schedules SET lease_until=NULL, lease_owner=NULL, status=?, attempts=?, last_error=?, next_run_at=?, updated_at=? WHERE id=?",
                    ("dead_letter" if terminal else "active", next_attempt, error_code,
                     (datetime.now(timezone.utc) + timedelta(minutes=min(60, 5 * next_attempt))).isoformat(), now_iso(), schedule_id),
                )
                conn.execute("UPDATE adtech_schedule_attempts SET outcome=?, error=?, finished_at=? WHERE schedule_id=? AND due_at=? AND attempt=?", ("dead_letter" if terminal else "failed", error_code, now_iso(), schedule_id, due_at, int(attempts) + 1))
                conn.commit(); conn.close()
                results.append({"schedule_id": schedule_id, "request_id": request_id, "status": "dead_letter" if terminal else "failed", "error": error_code, "attempts": next_attempt})
        try:
            process_outbox()
        except Exception:
            pass
        return results


if __name__ == "__main__":
    import time
    from backend.api.deps import adtech_control_tower, request_repo
    from backend.db.database import init_db

    init_db()
    scheduler = AdTechSchedulerService(request_repo, adtech_control_tower)
    owner = f"{os.uname().nodename}:{os.getpid()}"
    while True:
        try:
            scheduler.heartbeat(owner)
            scheduler.run_due(owner=owner)
        except Exception:
            pass
        time.sleep(30)
