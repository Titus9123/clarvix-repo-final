from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from io import BytesIO
from uuid import UUID, uuid4

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

from backend.core.errors import AppError
from backend.db.database import get_connection
from backend.db.repositories import ReportRepository, ServiceRequestRepository, WorkflowRunRepository, now_iso
from backend.schemas.common import ReportCreate, RequestStatus, RunStatus, ServiceType, WorkflowRunCreate
from backend.tools.adtech_scan import PublicAdTechScanner
from backend.services.adtech_delivery import deliver_report

ALLOWED_PROVIDERS = {"ga4", "search_console", "gtm", "meta_ads"}
READ_ONLY_PERMISSIONS = {"ga4": "analytics.readonly", "search_console": "webmasters.readonly", "gtm": "tagmanager.readonly", "meta_ads": "ads_read"}
CADENCES = {"daily", "weekly", "monthly"}


def _safe_text(value: object, limit: int = 400) -> str:
    return str(value).replace("\x00", " ")[:limit]


class AdTechControlTowerService:
    def __init__(self, request_repo: ServiceRequestRepository, run_repo: WorkflowRunRepository, report_repo: ReportRepository | None = None) -> None:
        self.request_repo, self.run_repo, self.report_repo = request_repo, run_repo, report_repo
        self.scanner = PublicAdTechScanner()

    def _request(self, request_id: UUID):
        request = self.request_repo.get(request_id)
        if request.service_type != ServiceType.ADTECH_CONTROL_TOWER:
            raise AppError("service_type_mismatch", "Request is not an AdTech Control Tower request", 400)
        return request

    def _sites(self, request) -> list[str]:
        sites = [str(x) for x in request.input_payload.get("client_sites", [request.website_url]) if x]
        if not sites or len(sites) > 5:
            raise AppError("invalid_client_sites", "Control Tower supports 1 to 5 client websites", 400)
        return sites

    @staticmethod
    def _markdown(results: list[dict], history: list[dict] | None = None) -> str:
        lines = ["# Clarvix AdWatch — AdTech Control Tower", "", "Automatically generated diagnostic output. Connected provider data is read-only; public findings are clearly marked when verification is unavailable.", ""]
        for item in results:
            lines += [f"## {item['url']}", f"Pages scanned: {item['pages_scanned']}" + (" (partial)" if item.get("partial") else ""), "", "### Findings"]
            lines += [f"- **{f['severity'].upper()} — {f['title']}**: {f['evidence']} Fix: {f['recommendation']}" for f in item["findings"]] or ["- No public findings."]
            lines.append("")
        if history:
            lines += ["## Historical comparison", "", f"Previous runs available: {len(history)}"]
        return "\n".join(lines)

    def execute_for_request(self, request_id: UUID):
        request = self._request(request_id)
        run = self.run_repo.create(WorkflowRunCreate(request_id=request.id, run_input={"input_payload": request.input_payload}))
        # AdWatch is a productized automation service.  Human review is an
        # optional operator feature, never a prerequisite for delivery.
        self.request_repo.update_status(request_id, RequestStatus.READY_TO_RUN)
        try:
            results = [self.scanner.scan(site) for site in self._sites(request)]
            history = self.history(request_id, 5)
            report = {"schema_version": "adtower.v1", "review_status": "automatically_generated", "read_only": True, "partial": any(x.get("partial") for x in results), "sites": results, "history": history}
            output = {"report_json": report, "report_markdown": self._markdown(results, history), "approval_required": False, "delivery": "automatic", "oauth_providers": sorted(ALLOWED_PROVIDERS)}
            if self.report_repo:
                self.report_repo.create(ReportCreate(request_id=request.id, run_id=run.id, service_type=ServiceType.ADTECH_CONTROL_TOWER, report_json=report, report_markdown=output["report_markdown"]))
            pass  # alerts are diffed against the previous snapshot by the scheduler (adtech_alerts.evaluate)
            output["delivery_result"] = deliver_report(request_id)
            updated = self.run_repo.update(run.id, RunStatus.APPROVED, output, None)
            self.request_repo.update_status(request_id, RequestStatus.COMPLETED)
            return updated
        except Exception as exc:
            self.run_repo.update(run.id, RunStatus.FAILED, {"phase": "public_scan"}, "public_scan_failed")
            self.request_repo.update_status(request_id, RequestStatus.FAILED)
            raise exc

    def _create_review_items(self, request_id: UUID, run_id: UUID, results: list[dict], create_review_items: bool = True) -> None:
        conn = get_connection(); now = now_iso()
        for site in results:
            for finding in site.get("findings", []):
                # Older/custom scanner adapters may omit the stable code. Derive a
                # deterministic fallback so alert persistence remains compatible.
                code = finding.get("code") or re.sub(r"[^a-z0-9]+", "_", finding.get("title", "finding").lower()).strip("_") or "finding"
                alert_key = f"{site['url']}::{code}"
                alert_id = str(uuid4())
                conn.execute("INSERT OR IGNORE INTO adtech_alerts (id, request_id, monitor_run_id, alert_key, severity, title, evidence, status, assigned_to, resolution_note, created_at, resolved_at, generated_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'open', NULL, NULL, ?, NULL, ?, ?)", (alert_id, str(request_id), str(run_id), alert_key, finding["severity"], finding["title"], _safe_text(finding["evidence"]), now, now, now))
                row = conn.execute("SELECT id FROM adtech_alerts WHERE request_id=? AND alert_key=?", (str(request_id), alert_key)).fetchone()
                if create_review_items:
                    conn.execute("INSERT INTO adtech_review_items VALUES (?, ?, ?, ?, 'pending', NULL, NULL, ?, ?)", (str(uuid4()), str(request_id), str(run_id), row[0], now, now))
        conn.commit(); conn.close()

    def register_connection(self, request_id: UUID, provider: str, external_account_ref: str, secret_ref: str, verification: dict | None = None) -> dict:
        self._request(request_id)
        if provider not in ALLOWED_PROVIDERS:
            raise AppError("unsupported_provider", "Unsupported provider", 400)
        if not secret_ref or secret_ref.startswith(("sk-", "ya29.", "EAA", "EAAB")):
            raise AppError("credential_rejected", "Pass a secret_ref handle, never an OAuth token", 400)
        connection_id = str(uuid4()); conn = get_connection()
        conn.execute("INSERT INTO adtech_connections VALUES (?, ?, ?, ?, ?, ?, ?, ?)", (connection_id, str(request_id), provider, _safe_text(external_account_ref, 200), json.dumps([READ_ONLY_PERMISSIONS[provider]]), _safe_text(secret_ref, 200), "verified" if verification else "connected", now_iso()))
        conn.commit(); conn.close()
        return {"id": connection_id, "request_id": str(request_id), "provider": provider, "external_account_ref": _safe_text(external_account_ref, 200), "permissions": [READ_ONLY_PERMISSIONS[provider]], "status": "verified" if verification else "connected", "read_only": True, "verification": verification or {"verified": False, "pending": True}}

    def list_connections(self, request_id: UUID) -> list[dict]:
        self._request(request_id); conn = get_connection(); rows = conn.execute("SELECT id, provider, external_account_ref, permissions, status, created_at FROM adtech_connections WHERE request_id = ?", (str(request_id),)).fetchall(); conn.close()
        return [{"id": r[0], "provider": r[1], "external_account_ref": r[2], "permissions": json.loads(r[3]), "status": r[4], "created_at": r[5], "read_only": True} for r in rows]

    def monitor_now(self, request_id: UUID, cadence: str = "weekly") -> dict:
        if cadence not in CADENCES: raise AppError("invalid_cadence", "Cadence must be daily, weekly, or monthly", 422)
        from backend.services.adtech_alerts import evaluate, previous_snapshot
        previous = previous_snapshot(str(request_id))
        run = self.execute_for_request(request_id); result = run.run_output["report_json"]
        evaluate(str(request_id), str(run.id), result, previous)
        monitor_id = str(uuid4()); conn = get_connection()
        conn.execute("INSERT INTO adtech_monitor_runs VALUES (?, ?, ?, ?, ?, ?)", (monitor_id, str(request_id), str(run.id), cadence, json.dumps(result), now_iso()))
        conn.commit(); conn.close()
        alerts = self.list_alerts(request_id)
        return {"id": monitor_id, "request_id": str(request_id), "run_id": str(run.id), "cadence": cadence, "status": "completed", "alerts": len([a for a in alerts if a["status"] == "open"]), "deduplicated": True, "delivery": "automatic"}

    def history(self, request_id: UUID, limit: int = 12) -> list[dict]:
        self._request(request_id); conn = get_connection(); rows = conn.execute("SELECT created_at, result_json, cadence FROM adtech_monitor_runs WHERE request_id=? ORDER BY created_at DESC LIMIT ?", (str(request_id), limit)).fetchall(); conn.close()
        return [{"created_at": r[0], "cadence": r[2], "sites": len(json.loads(r[1]).get("sites", []))} for r in rows]

    def list_alerts(self, request_id: UUID) -> list[dict]:
        self._request(request_id); conn = get_connection(); rows = conn.execute("SELECT id, alert_key, severity, title, evidence, status, assigned_to, resolution_note, created_at, resolved_at FROM adtech_alerts WHERE request_id=? ORDER BY created_at DESC", (str(request_id),)).fetchall(); conn.close()
        return [dict(r) for r in rows]

    def list_reviews(self, request_id: UUID) -> list[dict]:
        self._request(request_id); conn = get_connection(); rows = conn.execute("SELECT id, run_id, alert_id, status, assigned_to, comment, created_at, updated_at FROM adtech_review_items WHERE request_id=? ORDER BY created_at DESC", (str(request_id),)).fetchall(); conn.close()
        return [dict(r) for r in rows]

    def update_review(self, request_id: UUID, review_id: UUID, status: str, assigned_to: str | None, comment: str | None) -> dict:
        self._request(request_id)
        if status not in {"pending", "in_progress", "resolved", "rejected"}: raise AppError("invalid_review_status", "Invalid review status", 422)
        conn = get_connection(); now = now_iso(); cur = conn.execute("UPDATE adtech_review_items SET status=?, assigned_to=?, comment=?, updated_at=? WHERE id=? AND request_id=?", (status, _safe_text(assigned_to, 120) if assigned_to else None, _safe_text(comment, 1000) if comment else None, now, str(review_id), str(request_id)))
        if not cur.rowcount: conn.close(); raise AppError("review_not_found", "Review item not found", 404)
        conn.commit(); row = conn.execute("SELECT id, run_id, alert_id, status, assigned_to, comment, created_at, updated_at FROM adtech_review_items WHERE id=?", (str(review_id),)).fetchone(); conn.close(); return dict(row)

    def upsert_entity(self, request_id: UUID, entity_type: str, name: str, parent_id: str | None = None, metadata: dict | None = None) -> dict:
        self._request(request_id)
        if entity_type not in {"agency", "client", "site", "connection"}: raise AppError("invalid_entity_type", "Invalid Control Tower entity type", 422)
        conn = get_connection()
        if parent_id:
            parent = conn.execute("SELECT 1 FROM adtech_entities WHERE id = ? AND request_id = ?", (parent_id, str(request_id))).fetchone()
            if not parent:
                conn.close()
                raise AppError("entity_parent_not_found", "Parent entity does not belong to this request", 404)
        eid = str(uuid4()); conn.execute("INSERT OR IGNORE INTO adtech_entities VALUES (?, ?, ?, ?, ?, ?, ?)", (eid, str(request_id), entity_type, _safe_text(name, 200), parent_id, json.dumps(metadata or {}), now_iso())); conn.commit(); row = conn.execute("SELECT id, request_id, entity_type, name, parent_id, metadata_json, created_at FROM adtech_entities WHERE request_id=? AND entity_type=? AND name=?", (str(request_id), entity_type, _safe_text(name, 200))).fetchone(); conn.close(); return {**dict(row), "metadata": json.loads(row[5])}

    def list_entities(self, request_id: UUID) -> list[dict]:
        self._request(request_id)
        conn = get_connection()
        rows = conn.execute("SELECT id, request_id, entity_type, name, parent_id, metadata_json, created_at FROM adtech_entities WHERE request_id = ? ORDER BY created_at", (str(request_id),)).fetchall()
        conn.close()
        return [{**dict(row), "metadata": json.loads(row[5])} for row in rows]

    def latest_report_pdf(self, request_id: UUID) -> bytes:
        self._request(request_id); conn = get_connection(); row = conn.execute("SELECT report_markdown FROM reports WHERE request_id = ? ORDER BY created_at DESC LIMIT 1", (str(request_id),)).fetchone(); conn.close()
        if not row: raise AppError("report_not_found", "No AdTower report exists for this request", 404)
        output = BytesIO(); doc = SimpleDocTemplate(output, pagesize=A4, rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40); styles = getSampleStyleSheet(); story = []
        for line in row[0].splitlines():
            if line.startswith("# "): style = styles["Title"]
            elif line.startswith("## "): style = styles["Heading2"]; line = line[3:]
            elif line.startswith("### "): style = styles["Heading3"]; line = line[4:]
            else: style = styles["BodyText"]
            story += [Paragraph(_safe_text(line).replace("&", "&amp;").replace("<", "&lt;"), style), Spacer(1, 4)]
        doc.build(story); return output.getvalue()
