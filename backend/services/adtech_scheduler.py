from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

from backend.core.errors import AppError
from backend.db.database import get_connection
from backend.db.repositories import ServiceRequestRepository, now_iso
from backend.schemas.common import ServiceType
from backend.services.adtech_control_tower import AdTechControlTowerService

CADENCES = {"daily", "weekly", "monthly"}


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
        now = datetime.now(timezone.utc)
        conn = get_connection()
        row = conn.execute("SELECT id, created_at FROM adtech_schedules WHERE request_id = ?", (str(request_id),)).fetchone()
        schedule_id = row[0] if row else str(uuid4())
        if row:
            conn.execute("UPDATE adtech_schedules SET cadence = ?, next_run_at = ?, status = 'active', updated_at = ? WHERE request_id = ?", (cadence, _next_due(cadence, now).isoformat(), now_iso(), str(request_id)))
        else:
            conn.execute("INSERT INTO adtech_schedules VALUES (?, ?, ?, ?, NULL, 'active', NULL, ?, ?)", (schedule_id, str(request_id), cadence, _next_due(cadence, now).isoformat(), now_iso(), now_iso()))
        conn.commit(); conn.close()
        return self.get(request_id)

    def enqueue_now(self, request_id: UUID) -> dict:
        request = self.request_repo.get(request_id)
        if request.service_type != ServiceType.ADTECH_CONTROL_TOWER:
            raise AppError("service_type_mismatch", "Request is not an AdTech Control Tower request", 400)
        now = datetime.now(timezone.utc)
        conn = get_connection()
        row = conn.execute("SELECT id FROM adtech_schedules WHERE request_id = ?", (str(request_id),)).fetchone()
        schedule_id = row[0] if row else str(uuid4())
        if row:
            conn.execute("UPDATE adtech_schedules SET next_run_at = ?, status = 'active', lease_until = NULL, updated_at = ? WHERE request_id = ?", (now.isoformat(), now_iso(), str(request_id)))
        else:
            conn.execute("INSERT INTO adtech_schedules VALUES (?, ?, 'daily', ?, NULL, 'active', NULL, ?, ?)", (schedule_id, str(request_id), now.isoformat(), now_iso(), now_iso()))
        conn.commit(); conn.close()
        return self.get(request_id)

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

    def run_due(self, limit: int = 10) -> list[dict]:
        if limit < 1 or limit > 50:
            raise AppError("invalid_limit", "Scheduler limit must be between 1 and 50", 422)
        now = datetime.now(timezone.utc)
        lease_until = (now + timedelta(minutes=10)).isoformat()
        conn = get_connection()
        rows = conn.execute("SELECT id, request_id, cadence FROM adtech_schedules WHERE status = 'active' AND next_run_at <= ? AND (lease_until IS NULL OR lease_until < ?) ORDER BY next_run_at LIMIT ?", (now.isoformat(), now.isoformat(), limit)).fetchall()
        claimed = []
        for row in rows:
            changed = conn.execute("UPDATE adtech_schedules SET lease_until = ?, updated_at = ? WHERE id = ? AND status = 'active' AND (lease_until IS NULL OR lease_until < ?)", (lease_until, now_iso(), row[0], now.isoformat())).rowcount
            if changed:
                claimed.append(row)
        conn.commit(); conn.close()
        results = []
        for schedule_id, request_id, cadence in claimed:
            try:
                run = self.control_tower.execute_for_request(UUID(request_id))
                report = run.run_output["report_json"]
                monitor_id = str(uuid4())
                conn = get_connection()
                conn.execute("INSERT INTO adtech_monitor_runs VALUES (?, ?, ?, ?, ?, ?)", (monitor_id, request_id, str(run.id), cadence, json.dumps(report), now_iso()))
                next_run = _next_due(cadence, datetime.now(timezone.utc)).isoformat()
                conn.execute("UPDATE adtech_schedules SET next_run_at = ?, last_run_at = ?, lease_until = NULL, updated_at = ? WHERE id = ?", (next_run, now_iso(), now_iso(), schedule_id))
                conn.commit(); conn.close()
                results.append({"schedule_id": schedule_id, "request_id": request_id, "run_id": str(run.id), "monitor_id": monitor_id, "status": "needs_review"})
            except Exception as exc:
                conn = get_connection()
                conn.execute("UPDATE adtech_schedules SET lease_until = NULL, updated_at = ? WHERE id = ?", (now_iso(), schedule_id))
                conn.commit(); conn.close()
                # Background errors are intentionally reduced to a stable code.
                # Provider URLs, local paths, and implementation details must not
                # escape through the scheduler API.
                error_code = getattr(exc, "code", "scheduler_execution_failed")
                results.append({"schedule_id": schedule_id, "request_id": request_id, "status": "failed", "error": error_code})
        return results


if __name__ == "__main__":
    import time
    from backend.api.deps import adtech_control_tower, request_repo
    from backend.db.database import init_db

    init_db()
    scheduler = AdTechSchedulerService(request_repo, adtech_control_tower)
    while True:
        scheduler.run_due()
        time.sleep(30)
