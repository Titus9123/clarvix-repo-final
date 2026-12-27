from __future__ import annotations

from datetime import datetime, timezone

from backend.db.database import get_connection


def health_payload() -> dict:
    return {"status": "ok", "service": "adtower", "time": datetime.now(timezone.utc).isoformat()}


def readiness_payload() -> tuple[dict, int]:
    try:
        conn = get_connection()
        conn.execute("SELECT 1").fetchone()
        conn.close()
        return {"status": "ready", "database": "ok"}, 200
    except Exception:
        return {"status": "not_ready", "database": "unavailable"}, 503
