from __future__ import annotations

import hashlib
import json
import os
import re
from uuid import uuid4

from backend.db.database import get_connection
from backend.db.repositories import now_iso
from backend.services.adtech_delivery import queue_delivery

SEVERITY_RANK = {"low": 1, "medium": 2, "high": 3, "critical": 4}


def _code(finding: dict) -> str:
    return finding.get("code") or re.sub(r"[^a-z0-9]+", "_", str(finding.get("title", "finding")).lower()).strip("_") or "finding"


def snapshot(report: dict) -> dict[str, dict]:
    out: dict[str, dict] = {}
    for site in report.get("sites", []):
        for f in site.get("findings", []):
            out[f"{site.get('url')}::{_code(f)}"] = {"severity": str(f.get("severity", "low")).lower(), "title": str(f.get("title", "")), "evidence": str(f.get("evidence", ""))[:400]}
    return out


def previous_snapshot(request_id: str) -> dict[str, dict] | None:
    conn = get_connection()
    row = conn.execute("SELECT result_json FROM adtech_monitor_runs WHERE request_id=? ORDER BY created_at DESC LIMIT 1", (request_id,)).fetchone()
    conn.close()
    if not row:
        return None
    return snapshot(json.loads(row[0]))


def evaluate(request_id: str, run_id: str, report: dict, previous: dict[str, dict] | None) -> list[str]:
    """Compare with the previous snapshot. Returns alert ids that should be notified (grouped later).

    Rules: first run records a baseline without notifying. Later runs alert on new findings or
    severity increases at/above ADTECH_ALERT_MIN_SEVERITY (default medium). Repeated unchanged
    findings are grouped into the existing alert (occurrences++), never duplicated. Findings that
    disappear are auto-resolved.
    """
    minimum = SEVERITY_RANK.get(os.getenv("ADTECH_ALERT_MIN_SEVERITY", "medium").lower(), 2)
    current = snapshot(report)
    now = now_iso()
    notify: list[str] = []
    conn = get_connection()
    for key, item in current.items():
        existing = conn.execute("SELECT id, severity, status, occurrences FROM adtech_alerts WHERE request_id=? AND alert_key=?", (request_id, key)).fetchone()
        rank = SEVERITY_RANK.get(item["severity"], 1)
        if existing:
            prev_rank = SEVERITY_RANK.get(str(existing[1]).lower(), 1)
            worsened = previous is not None and key in previous and rank > SEVERITY_RANK.get(previous[key]["severity"], 1)
            reopened = existing[2] != "open"
            conn.execute(
                "UPDATE adtech_alerts SET occurrences=occurrences+1, last_seen_at=?, severity=?, evidence=?, status='open', resolved_at=CASE WHEN ? THEN NULL ELSE resolved_at END WHERE id=?",
                (now, item["severity"], item["evidence"], 1 if reopened else 0, existing[0]),
            )
            if previous is not None and rank >= minimum and (worsened or reopened or key not in previous):
                notify.append(existing[0])
            elif previous is None and existing[2] == "open" and rank > prev_rank:
                pass
            continue
        alert_id = str(uuid4())
        baseline = previous is None
        conn.execute(
            """INSERT INTO adtech_alerts (id, request_id, monitor_run_id, alert_key, severity, title, evidence, status, assigned_to, resolution_note, created_at, resolved_at, occurrences, last_seen_at, generated_at, delivery_status)
               VALUES (?, ?, ?, ?, ?, ?, ?, 'open', NULL, NULL, ?, NULL, 1, ?, ?, ?)""",
            (alert_id, request_id, run_id, key, item["severity"], item["title"][:200], item["evidence"], now, now, now, "baseline" if baseline else "pending"),
        )
        if not baseline and rank >= minimum:
            notify.append(alert_id)
    if previous is not None:
        for key in previous:
            if key not in current:
                conn.execute("UPDATE adtech_alerts SET status='resolved', resolved_at=? WHERE request_id=? AND alert_key=? AND status='open'", (now, request_id, key))
    conn.commit(); conn.close()
    if notify:
        digest = hashlib.sha256(",".join(sorted(notify)).encode()).hexdigest()[:16]
        queue_delivery(request_id, "alert", "", f"alert:{request_id}:{run_id}:{digest}", notify)
    return notify
