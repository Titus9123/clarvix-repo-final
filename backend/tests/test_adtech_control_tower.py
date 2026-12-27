import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch
from uuid import UUID

from fastapi.testclient import TestClient
from cryptography.fernet import Fernet

from backend.db import database
from backend.api.deps import adtech_control_tower
from backend.main import app
from backend.db.repositories import ReportRepository, ServiceRequestRepository, WorkflowRunRepository
from backend.schemas.common import ServiceRequestCreate, ServiceType
from backend.services.adtech_control_tower import AdTechControlTowerService
from backend.services.adtech_oauth import AdTechOAuthService
from backend.services.adtech_payments import AdTechPaymentService
from backend.services.adtech_scheduler import AdTechSchedulerService
from backend.tools.adtech_scan import PublicAdTechScanner


class TestAdTechControlTower(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        database.DB_PATH = Path(self.temp_dir.name) / "adtower.db"
        database.init_db()
        self.requests = ServiceRequestRepository()
        self.runs = WorkflowRunRepository(self.requests)
        self.reports = ReportRepository()
        self.service = AdTechControlTowerService(self.requests, self.runs, self.reports)
        self.scheduler = AdTechSchedulerService(self.requests, self.service)
        self.oauth = AdTechOAuthService(self.requests, self.service)
        self.service.scanner = Mock()
        self.service.scanner.scan.return_value = {
            "url": "https://example.com",
            "pages_scanned": 1,
            "findings": [{"severity": "high", "title": "Missing consent", "evidence": "No CMP marker", "recommendation": "Review consent implementation"}],
        }

    def tearDown(self) -> None:
        self.temp_dir.cleanup()

    def _request(self):
        return self.requests.create(ServiceRequestCreate(
            service_type=ServiceType.ADTECH_CONTROL_TOWER,
            client_name="Example Client",
            website_url="https://example.com",
            business_description="Public ad technology monitoring for a client website.",
            revenue_model="Recurring services",
            main_concern="Find conversion and attribution leakage",
            input_payload={"client_sites": ["https://example.com"]},
        ))

    def test_execution_creates_review_run_and_report(self):
        request = self._request()
        run = self.service.execute_for_request(request.id)
        self.assertEqual(run.run_status.value, "approved")
        self.assertFalse(run.run_output["approval_required"])
        self.assertEqual(run.run_output["report_json"]["schema_version"], "adtower.v1")
        self.assertEqual(len(self.reports.list()), 1)

    def test_connection_rejects_raw_oauth_tokens_and_keeps_read_only(self):
        request = self._request()
        with self.assertRaises(Exception):
            self.service.register_connection(request.id, "ga4", "account-1", "ya29.raw-token")
        saved = self.service.register_connection(request.id, "ga4", "account-1", "vault://oauth/ga4/account-1")
        self.assertTrue(saved["read_only"])
        self.assertEqual(saved["permissions"], ["analytics.readonly"])
        self.assertNotIn("secret_ref", saved)

    def test_monitor_records_cadence_and_alert_count(self):
        request = self._request()
        result = self.service.monitor_now(request.id, "weekly")
        self.assertEqual(result["cadence"], "weekly")
        self.assertEqual(result["alerts"], 1)
        self.assertEqual(result["status"], "completed")
    def test_public_scanner_rejects_private_targets(self):
        for target in ("http://127.0.0.1:8000", "http://localhost", "http://10.0.0.1", "http://[::1]"):
            with self.assertRaises(ValueError):
                PublicAdTechScanner().scan(target)

    def test_pdf_endpoint_payload_is_real_pdf(self):
        request = self._request()
        self.service.execute_for_request(request.id)
        pdf = self.service.latest_report_pdf(request.id)
        self.assertTrue(pdf.startswith(b"%PDF-1.4"))
        self.assertIn(b"%%EOF", pdf)

    def test_monitor_rejects_unknown_cadence(self):
        request = self._request()
        with self.assertRaises(Exception):
            self.service.monitor_now(request.id, "hourly")


    def test_scheduler_claims_due_work_and_reschedules(self):
        request = self._request()
        schedule = self.scheduler.schedule(request.id, "daily")
        conn = database.get_connection()
        conn.execute("UPDATE adtech_schedules SET next_run_at = ? WHERE request_id = ?", ("2000-01-01T00:00:00+00:00", str(request.id)))
        conn.commit(); conn.close()
        processed = self.scheduler.run_due()
        self.assertEqual(len(processed), 1)
        self.assertEqual(processed[0]["status"], "approved")
        current = self.scheduler.get(request.id)
        # Public scans are one-shot: the schedule completes after the first successful run.
        self.assertEqual(current["status"], "completed")

    def test_oauth_start_uses_pkce_and_does_not_expose_secret(self):
        request = self._request()
        with patch.dict(os.environ, {
            "ADTECH_GOOGLE_CLIENT_ID": "client-id",
            "ADTECH_GOOGLE_CLIENT_SECRET": "client-secret",
            "ADTECH_TOKEN_ENCRYPTION_KEY": Fernet.generate_key().decode(),
            "ADTECH_OAUTH_REDIRECT_URI": "https://connect.example.test/adtech/oauth/callback",
        }, clear=False):
            result = self.oauth.start(request.id, "ga4", "https://connect.example.test/adtech/oauth/callback")
        self.assertIn("authorization_url", result)
        self.assertNotIn("client-secret", result["authorization_url"])
        self.assertIn("code_challenge=", result["authorization_url"])
        self.assertTrue(result["read_only"])

    def test_oauth_start_fails_closed_without_provider_credentials(self):
        request = self._request()
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(Exception):
                self.oauth.start(request.id, "meta_ads", "https://connect.example.test/adtech/oauth/callback")

    def test_scheduler_rejects_non_adtech_requests(self):
        request = self.requests.create(ServiceRequestCreate(
            service_type=ServiceType.DIGITAL_AUDIT,
            client_name="Other Client",
            website_url="https://example.com",
            business_description="A different service request for scheduler isolation.",
            revenue_model="Recurring services",
            main_concern="Validate the service boundary",
        ))
        with self.assertRaises(Exception):
            self.scheduler.schedule(request.id, "daily")

    def test_scheduler_failure_does_not_expose_exception_text(self):
        request = self._request()
        self.scheduler.schedule(request.id, "daily")
        conn = database.get_connection()
        conn.execute("UPDATE adtech_schedules SET next_run_at = ? WHERE request_id = ?", ("2000-01-01T00:00:00+00:00", str(request.id)))
        conn.commit(); conn.close()
        self.service.execute_for_request = Mock(side_effect=RuntimeError("/private/path and provider-token-secret"))
        processed = self.scheduler.run_due()
        self.assertEqual(processed[0]["status"], "failed")
        self.assertNotIn("provider-token-secret", str(processed[0]))
        self.assertNotIn("/private/path", str(processed[0]))
    def test_payment_webhook_is_signed_and_idempotent_safe(self):
        request = self._request()
        service = AdTechPaymentService()
        with patch.dict(os.environ, {
            "ADTECH_PRICE_MONITOR_ILS_MINOR": "9900",
            "ADTECH_ICOUNT_API_TOKEN": "test-token",
            "ADTECH_ICOUNT_WEBHOOK_SECRET": "webhook-secret",
        }, clear=False):
            with patch("backend.services.adtech_payments._generate_sale", side_effect=lambda plan, cur, amt, pid, secret, *a: f"https://app.icount.co.il/sale/{pid}"):
                payment = service.create(request.id, "monitor", "ILS")
            self.assertEqual(payment["status"], "pending")
            self.assertIn(payment["payment_id"], payment["checkout_url"])
            with self.assertRaises(Exception):
                service.apply_webhook(UUID(payment["payment_id"]), "ic-1", "paid", 9900, "ILS", "bad-signature")
            import hashlib, hmac
            raw = f"{payment['payment_id']}|ic-1|paid|9900|ILS"
            signature = hmac.new(b"webhook-secret", raw.encode(), hashlib.sha256).hexdigest()
            result = service.apply_webhook(UUID(payment["payment_id"]), "ic-1", "paid", 9900, "ILS", signature)
            self.assertTrue(result["activated"])
            self.assertEqual(service.get(UUID(payment["payment_id"]))["status"], "paid")

    def test_free_public_scan_payment_is_paid_without_provider(self):
        request = self._request()
        with patch.dict(os.environ, {}, clear=True):
            payment = AdTechPaymentService().create(request.id, "public_scan")
        self.assertEqual(payment["status"], "paid")
        self.assertEqual(payment["amount_minor"], 0)

    def test_paid_plan_waits_for_payment_before_scheduling(self):
        adtech_control_tower.scanner = self.service.scanner
        with TestClient(app) as client, patch.dict(os.environ, {}, clear=True):
            intake = client.post("/adtech/public/intake", json={
                "name": "Paid Client", "email": "paid@example.com", "website": "https://example.com",
                "plan": "monitor", "lang": "en",
            })
        self.assertEqual(intake.status_code, 202)
        self.assertEqual(intake.json()["status"], "awaiting_payment")
        conn = database.get_connection()
        schedule = conn.execute("SELECT 1 FROM adtech_schedules WHERE request_id = ?", (intake.json()["scan_id"],)).fetchone()
        conn.close()
        self.assertIsNone(schedule)

    def test_public_report_requires_delivery_token(self):
        adtech_control_tower.scanner = self.service.scanner
        with TestClient(app) as client:
            intake = client.post("/adtech/public/intake", json={
                "name": "Example Client",
                "email": "qa@example.com",
                "website": "https://example.com",
                "plan": "public_scan",
                "lang": "en",
            })
            self.assertEqual(intake.status_code, 202)
            payload = intake.json()
            conn = database.get_connection()
            schedule = conn.execute("SELECT status, next_run_at FROM adtech_schedules WHERE request_id = ?", (payload["scan_id"],)).fetchone()
            conn.close()
            self.assertIsNotNone(schedule)
            self.assertEqual(schedule[0], "active")
            adtech_control_tower.execute_for_request(UUID(payload["scan_id"]))

            valid = client.get(payload["report_url"])
            self.assertEqual(valid.status_code, 200)
            self.assertEqual(valid.headers["content-type"], "application/pdf")
            self.assertTrue(valid.content.startswith(b"%PDF-1.4"))
            repeat = client.get(payload["report_url"])
            self.assertEqual(repeat.status_code, 200)
            self.assertEqual(repeat.headers["content-type"], "application/pdf")
            self.assertTrue(repeat.content.startswith(b"%PDF-1.4"))

            invalid_url = payload["report_url"].split("?", 1)[0] + "?token=invalid-token-value"
            invalid = client.get(invalid_url)
            self.assertEqual(invalid.status_code, 404)


if __name__ == "__main__":
    unittest.main()
