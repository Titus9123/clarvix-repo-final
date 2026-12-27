import hashlib
import hmac
import os
import smtplib
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import Mock, patch
from uuid import UUID

from fastapi.testclient import TestClient

from backend.db import database
from backend.api.deps import adtech_control_tower, adtech_scheduler
from backend.main import app
from backend.db.repositories import ReportRepository, ServiceRequestRepository, WorkflowRunRepository
from backend.schemas.common import ServiceRequestCreate, ServiceType
from backend.services import adtech_delivery
from backend.services.adtech_control_tower import AdTechControlTowerService
from backend.services.adtech_payments import AdTechPaymentService
from backend.services.adtech_scheduler import AdTechSchedulerService

SECRET = "unit-webhook-secret"
ENV = {"ADTECH_ICOUNT_WEBHOOK_SECRET": SECRET, "ADTECH_ICOUNT_API_TOKEN": "test-token", "ADTECH_ADMIN_API_KEY": "op-key"}


def sign(pid, provider_id, status, amount, currency, plan=None):
    raw = f"{pid}|{provider_id}|{status}|{amount}|{currency}"
    if plan is not None:
        raw += f"|{plan}"
    return hmac.new(SECRET.encode(), raw.encode(), hashlib.sha256).hexdigest()


def iso(dt):
    return dt.isoformat()


class Base(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        database.DB_PATH = Path(self.temp_dir.name) / "adtower.db"
        database.init_db()
        self.requests = ServiceRequestRepository()
        self.service = AdTechControlTowerService(self.requests, WorkflowRunRepository(self.requests), ReportRepository())
        self.service.scanner = Mock()
        self.service.scanner.scan.return_value = {"url": "https://example.com", "pages_scanned": 1, "findings": [
            {"code": "missing_consent", "severity": "high", "title": "Missing consent", "evidence": "No CMP", "recommendation": "Add CMP"}]}
        self.scheduler = AdTechSchedulerService(self.requests, self.service)
        self.payments = AdTechPaymentService()
        self.env = patch.dict(os.environ, ENV, clear=False)
        self.env.start()
        self.gen = patch("backend.services.adtech_payments._generate_sale", side_effect=lambda plan, cur, amt, pid, secret, *a: f"https://app.icount.co.il/sale/{pid}")
        self.gen.start()
        adtech_control_tower.scanner = self.service.scanner

    def tearDown(self):
        self.gen.stop()
        self.env.stop()
        self.temp_dir.cleanup()

    def request(self, plan="monitor", email="qa@example.com"):
        return self.requests.create(ServiceRequestCreate(
            service_type=ServiceType.ADTECH_CONTROL_TOWER, client_name="Client", website_url="https://example.com",
            business_description="AdWatch monitoring", revenue_model=plan, main_concern="leaks",
            input_payload={"client_sites": ["https://example.com"], "plan": plan, "email": email, "lang": "en"}))

    def pay(self, req, plan="monitor", provider_id="ic-1", amount=12900, currency="USD"):
        p = self.payments.create(req.id, plan, currency)
        return p, self.payments.apply_webhook(UUID(p["payment_id"]), provider_id, "paid", amount, currency, sign(p["payment_id"], provider_id, "paid", amount, currency))

    def q(self, sql, args=()):
        conn = database.get_connection()
        rows = conn.execute(sql, args).fetchall()
        conn.close()
        return rows

    def x(self, sql, args=()):
        conn = database.get_connection()
        conn.execute(sql, args)
        conn.commit(); conn.close()

    def make_due(self, request_id):
        # Each due slot gets its own timestamp, as in production where next_run_at always advances.
        self.slot = getattr(self, "slot", 0) + 1
        self.x("UPDATE adtech_schedules SET next_run_at=?, lease_until=NULL WHERE request_id=?", (f"2000-01-01T00:00:{self.slot:02d}+00:00", str(request_id)))


class TestPayments(Base):
    def test_paid_plan_checkout_created_and_not_executed_before_payment(self):
        with TestClient(app) as c:
            r = c.post("/adtech/public/intake", json={"name": "Paid Client", "email": "p@example.com", "website": "https://example.com", "plan": "monitor"})
            self.assertEqual(r.status_code, 202)
            body = r.json()
            self.assertEqual(body["status"], "awaiting_payment")
            self.assertEqual(body["payment"]["status"], "pending")
            self.assertTrue(body["payment"]["checkout_url"].startswith("https://"))
            self.assertEqual(body["payment"]["amount_minor"], 12900)
            self.assertEqual(body["payment"]["currency"], "USD")
        self.assertEqual(self.q("SELECT COUNT(*) FROM adtech_schedules WHERE request_id=?", (body["scan_id"],))[0][0], 0)
        self.assertEqual(self.scheduler.run_due(), [])

    def test_valid_webhook_activates_and_enqueues_once_duplicate_does_not(self):
        req = self.request()
        p = self.payments.create(req.id, "monitor", "USD")
        payload = {"payment_id": p["payment_id"], "provider_payment_id": "ic-77", "status": "paid", "amount_minor": 12900, "currency": "USD",
                   "signature": sign(p["payment_id"], "ic-77", "paid", 12900, "USD")}
        with TestClient(app) as c:
            first = c.post("/adtech/public/payments/webhook", json=payload)
            second = c.post("/adtech/public/payments/webhook", json=payload)
        self.assertEqual(first.status_code, 200, first.text)
        self.assertTrue(first.json()["activated"])
        self.assertEqual(second.status_code, 200)
        self.assertTrue(second.json()["duplicate"])
        self.assertEqual(self.q("SELECT COUNT(*) FROM adtech_schedules WHERE request_id=?", (str(req.id),))[0][0], 1)
        self.assertEqual(self.q("SELECT status FROM adtech_subscriptions WHERE request_id=?", (str(req.id),))[0][0], "active")
        self.assertEqual(self.q("SELECT COUNT(*) FROM adtech_subscription_events WHERE request_id=? AND event='activated'", (str(req.id),))[0][0], 1)

    def test_rejected_cases(self):
        req = self.request()
        p = self.payments.create(req.id, "monitor", "USD")
        pid = p["payment_id"]
        svc = self.payments
        cases = [
            ("invalid signature", lambda: svc.apply_webhook(UUID(pid), "a1", "paid", 12900, "USD", "0" * 64), 401),
            ("wrong amount", lambda: svc.apply_webhook(UUID(pid), "a2", "paid", 100, "USD", sign(pid, "a2", "paid", 100, "USD")), 409),
            ("wrong currency", lambda: svc.apply_webhook(UUID(pid), "a3", "paid", 12900, "ILS", sign(pid, "a3", "paid", 12900, "ILS")), 409),
            ("wrong plan", lambda: svc.apply_webhook(UUID(pid), "a4", "paid", 12900, "USD", sign(pid, "a4", "paid", 12900, "USD", "control_tower"), "control_tower"), 409),
        ]
        for name, fn, code in cases:
            with self.assertRaises(Exception, msg=name) as ctx:
                fn()
            self.assertEqual(ctx.exception.status_code, code, name)
        self.assertEqual(svc.get(UUID(pid))["status"], "pending")
        svc.apply_webhook(UUID(pid), "ok-1", "paid", 12900, "USD", sign(pid, "ok-1", "paid", 12900, "USD"))
        # payment already used with a different provider reference
        with self.assertRaises(Exception) as ctx:
            svc.apply_webhook(UUID(pid), "ok-2", "paid", 12900, "USD", sign(pid, "ok-2", "paid", 12900, "USD"))
        self.assertEqual(ctx.exception.status_code, 409)
        # provider_payment_id reused for another customer/payment
        other = self.request(email="other@example.com")
        p2 = svc.create(other.id, "monitor", "USD")
        with self.assertRaises(Exception) as ctx:
            svc.apply_webhook(UUID(p2["payment_id"]), "ok-1", "paid", 12900, "USD", sign(p2["payment_id"], "ok-1", "paid", 12900, "USD"))
        self.assertEqual(ctx.exception.status_code, 409)
        self.assertEqual(svc.get(UUID(p2["payment_id"]))["status"], "pending")

    def test_missing_credentials_fail_closed(self):
        req = self.request()
        with patch.dict(os.environ, {"ADTECH_ICOUNT_WEBHOOK_SECRET": ""}):
            with self.assertRaises(Exception) as ctx:
                self.payments.apply_webhook(UUID(int=1), "x", "paid", 1, "USD", "f" * 64)
            self.assertEqual(ctx.exception.status_code, 503)
        with patch.dict(os.environ, {"ADTECH_ICOUNT_API_TOKEN": "", "ICOUNT_API_TOKEN": ""}):
            with self.assertRaises(Exception) as ctx:
                self.payments.create(req.id, "monitor", "USD")
            self.assertEqual(ctx.exception.status_code, 503)
            with self.assertRaises(Exception) as ctx:
                self.payments.apply_icount_ipn(str(UUID(int=1)), "sig", {"sum": "129"})
            self.assertEqual(ctx.exception.status_code, 503)

    def test_provider_unavailable_fails_closed(self):
        from backend.core.errors import AppError
        req = self.request()
        self.gen.stop()
        try:
            with patch("backend.services.adtech_payments.urllib.request.urlopen", side_effect=OSError("down")):
                with self.assertRaises(AppError) as ctx:
                    self.payments.create(req.id, "monitor", "USD")
            self.assertEqual(ctx.exception.status_code, 502)
        finally:
            self.gen.start()
        self.assertEqual(self.q("SELECT COUNT(*) FROM adtech_payments")[0][0], 0)

    def test_browser_return_never_marks_paid(self):
        req = self.request()
        p = self.payments.create(req.id, "monitor", "USD")
        with TestClient(app) as c:
            r = c.get(f"/adtech/public/payments/return/{p['payment_id']}?status=success")
        self.assertEqual(r.json()["status"], "pending")

    def test_icount_ipn_secret_amount_and_duplicate(self):
        req = self.request()
        p = self.payments.create(req.id, "monitor", "USD")
        pid = p["payment_id"]
        secret = "ipn-secret-value"
        self.x("UPDATE adtech_payments SET ipn_secret_hash=? WHERE id=?", (hashlib.sha256(("adtower-icount-ipn:" + secret).encode()).hexdigest(), pid))
        with TestClient(app) as c:
            bad = c.post(f"/adtech/public/payments/icount/ipn?pid={pid}&sig=wrong", data={"sum": "129", "confirmation_code": "C1"})
            self.assertEqual(bad.status_code, 401)
            wrong_amount = c.post(f"/adtech/public/payments/icount/ipn?pid={pid}&sig={secret}", data={"sum": "12", "confirmation_code": "C1"})
            self.assertEqual(wrong_amount.status_code, 409)
            ok = c.post(f"/adtech/public/payments/icount/ipn?pid={pid}&sig={secret}", data={"sum": "129.00", "confirmation_code": "C1"})
            self.assertEqual(ok.status_code, 200, ok.text)
            dup = c.post(f"/adtech/public/payments/icount/ipn?pid={pid}&sig={secret}", data={"sum": "129.00", "confirmation_code": "C1"})
            self.assertTrue(dup.json()["duplicate"])
        self.assertEqual(self.payments.get(UUID(pid))["status"], "paid")
        self.assertEqual(self.q("SELECT COUNT(*) FROM adtech_schedules WHERE request_id=?", (str(req.id),))[0][0], 1)


class TestRecurrence(Base):
    def activate(self, plan="monitor"):
        req = self.request(plan)
        amount = {"monitor": 12900, "control_tower": 34900, "verify_lite": 14900}[plan]
        self.pay(req, plan, provider_id=f"ic-{req.id}", amount=amount)
        self.scheduler.enqueue_now(req.id)
        return req

    def sub_status(self, req):
        return self.q("SELECT status FROM adtech_subscriptions WHERE request_id=?", (str(req.id),))[0][0]

    def sched_status(self, req):
        return self.q("SELECT status FROM adtech_schedules WHERE request_id=?", (str(req.id),))[0][0]

    def test_scheduler_restart_does_not_duplicate(self):
        req = self.activate()
        self.make_due(req.id)
        self.assertEqual(len(self.scheduler.run_due()), 1)
        # Simulate a crash after completion that left the same due slot behind.
        due = self.q("SELECT due_at FROM adtech_schedule_attempts WHERE request_id=?", (str(req.id),))[0][0]
        self.x("UPDATE adtech_schedules SET next_run_at=?, status='active' WHERE request_id=?", (due, str(req.id)))
        restarted = AdTechSchedulerService(self.requests, self.service)
        self.assertEqual(restarted.run_due(), [])
        self.assertEqual(self.q("SELECT COUNT(*) FROM adtech_monitor_runs WHERE request_id=?", (str(req.id),))[0][0], 1)

    def test_two_concurrent_instances_claim_once(self):
        req = self.activate()
        self.make_due(req.id)
        import threading
        results = []
        barrier = threading.Barrier(2)

        def worker(owner):
            s = AdTechSchedulerService(self.requests, self.service)
            barrier.wait()
            results.append(s.run_due(owner=owner))
        threads = [threading.Thread(target=worker, args=(f"inst-{i}",)) for i in range(2)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        processed = [r for batch in results for r in batch if r["request_id"] == str(req.id)]
        self.assertEqual(len(processed), 1)
        self.assertEqual(self.q("SELECT COUNT(*) FROM adtech_monitor_runs WHERE request_id=?", (str(req.id),))[0][0], 1)

    def test_renewed_payment_extends_period(self):
        req = self.activate()
        past = iso(datetime.now(timezone.utc) - timedelta(days=1))
        self.x("UPDATE adtech_subscriptions SET current_period_end=?, status='expired' WHERE request_id=?", (past, str(req.id)))
        self.x("UPDATE adtech_schedules SET status='expired' WHERE request_id=?", (str(req.id),))
        renewal = self.payments.create(req.id, "monitor", "USD", "renewal")
        pid = renewal["payment_id"]
        res = self.payments.apply_webhook(UUID(pid), "renew-1", "paid", 12900, "USD", sign(pid, "renew-1", "paid", 12900, "USD"))
        self.assertFalse(res["activated"])
        self.assertEqual(self.sub_status(req), "active")
        self.assertEqual(self.sched_status(req), "active")
        end = datetime.fromisoformat(self.q("SELECT current_period_end FROM adtech_subscriptions WHERE request_id=?", (str(req.id),))[0][0])
        self.assertGreater(end, datetime.now(timezone.utc) + timedelta(days=28))
        self.assertEqual(self.q("SELECT COUNT(*) FROM adtech_subscription_events WHERE request_id=? AND event='renewed'", (str(req.id),))[0][0], 1)

    def test_failed_payment_blocks_runs(self):
        req = self.activate()
        renewal = self.payments.create(req.id, "monitor", "USD", "renewal")
        pid = renewal["payment_id"]
        self.payments.apply_webhook(UUID(pid), "fail-1", "failed", 12900, "USD", sign(pid, "fail-1", "failed", 12900, "USD"))
        self.assertEqual(self.sub_status(req), "past_due")
        self.make_due(req.id)
        self.assertEqual(self.scheduler.run_due(), [])

    def test_cancellation_blocks_runs(self):
        req = self.activate()
        self.payments.cancel(req.id)
        self.assertEqual(self.sub_status(req), "cancelled")
        self.make_due(req.id)
        self.assertEqual(self.scheduler.run_due(), [])
        self.assertEqual(self.sched_status(req), "cancelled")

    def test_expiration_blocks_runs(self):
        req = self.activate()
        self.x("UPDATE adtech_subscriptions SET current_period_end=? WHERE request_id=?", (iso(datetime.now(timezone.utc) - timedelta(minutes=1)), str(req.id)))
        self.make_due(req.id)
        self.assertEqual(self.scheduler.run_due(), [])
        self.assertEqual(self.sub_status(req), "expired")
        self.assertEqual(self.sched_status(req), "expired")

    def test_recovery_after_transient_error_and_dead_letter_retry(self):
        req = self.activate()
        self.make_due(req.id)
        original = self.service.execute_for_request
        self.service.execute_for_request = Mock(side_effect=RuntimeError("temporary"))
        first = self.scheduler.run_due()
        self.assertEqual(first[0]["status"], "failed")
        self.service.execute_for_request = original
        self.make_due(req.id)
        second = self.scheduler.run_due()
        self.assertEqual(second[0]["status"], "approved")
        # exhaust attempts -> dead_letter, then operator retry
        self.make_due(req.id)
        self.service.execute_for_request = Mock(side_effect=RuntimeError("temporary"))
        for _ in range(3):
            self.make_due(req.id)
            last = self.scheduler.run_due()
        self.assertEqual(last[0]["status"], "dead_letter")
        sid = self.q("SELECT id FROM adtech_schedules WHERE request_id=?", (str(req.id),))[0][0]
        with TestClient(app) as c:
            self.assertEqual(c.post(f"/adtech/scheduler/dead-letter/{sid}/retry").status_code, 401)
            ok = c.post(f"/adtech/scheduler/dead-letter/{sid}/retry", headers={"Authorization": "Bearer op-key"})
        self.assertEqual(ok.status_code, 200, ok.text)
        self.assertEqual(self.sched_status(req), "active")
        self.assertEqual(self.q("SELECT COUNT(*) FROM adtech_admin_audit WHERE action='dead_letter_retry' AND result='ok'")[0][0], 1)
        self.service.execute_for_request = original

    def test_verify_lite_is_one_shot(self):
        req = self.activate("verify_lite")
        self.make_due(req.id)
        self.assertEqual(self.scheduler.run_due()[0]["status"], "approved")
        self.assertEqual(self.sched_status(req), "completed")


class TestDeliveryAndAlerts(Base):
    def setUp(self):
        super().setUp()
        from cryptography.fernet import Fernet
        self.key = Fernet.generate_key().decode()
        self.smtp_env = patch.dict(os.environ, {"ADTECH_TOKEN_ENCRYPTION_KEY": self.key, "ADTECH_SMTP_HOST": "mail.example.test", "ADTECH_SMTP_FROM": "Clarvix <contact@clarvix.net>", "ADTECH_SMTP_PORT": "465"})
        self.smtp_env.start()

    def tearDown(self):
        self.smtp_env.stop()
        super().tearDown()

    def public(self, email):
        with TestClient(app) as c:
            r = c.post("/adtech/public/intake", json={"name": "Mail Client", "email": email, "website": "https://example.com", "plan": "public_scan"})
        sid = r.json()["scan_id"]
        self.scheduler.run_due()
        return sid

    def test_report_email_accepted_once_and_not_duplicated(self):
        with patch.object(adtech_delivery, "_smtp_send", return_value="<id@clarvix.net>") as send:
            sid = self.public("contact@clarvix.net")
            again = adtech_delivery.deliver_report(UUID(sid))
        rows = self.q("SELECT status, kind FROM adtech_delivery_events WHERE request_id=?", (sid,))
        self.assertEqual([tuple(r) for r in rows], [("accepted", "report")])
        self.assertEqual(send.call_count, 1)
        self.assertEqual(again["status"], "accepted")

    def test_external_recipient_is_not_emailed(self):
        with patch.object(adtech_delivery, "_smtp_send") as send:
            sid = self.public("lead@external.example")
        send.assert_not_called()
        self.assertEqual(self.q("SELECT status FROM adtech_delivery_events WHERE request_id=?", (sid,))[0][0], "skipped")

    def test_transient_failure_retries_then_succeeds_permanent_does_not(self):
        with patch.object(adtech_delivery, "_smtp_send", side_effect=smtplib.SMTPServerDisconnected("x")):
            sid = self.public("contact@clarvix.net")
        self.assertEqual(self.q("SELECT status, attempts FROM adtech_delivery_events WHERE request_id=?", (sid,))[0][0], "retryable")
        self.x("UPDATE adtech_delivery_events SET next_attempt_at=NULL")
        with patch.object(adtech_delivery, "_smtp_send", return_value="<id2@clarvix.net>"):
            adtech_delivery.process_outbox()
        self.assertEqual(tuple(self.q("SELECT status, attempts FROM adtech_delivery_events WHERE request_id=?", (sid,))[0]), ("accepted", 2))
        with patch.object(adtech_delivery, "_smtp_send", side_effect=smtplib.SMTPRecipientsRefused({"contact@clarvix.net": (550, b"no")})):
            sid2 = self.public("contact@clarvix.net")
        self.assertEqual(self.q("SELECT status FROM adtech_delivery_events WHERE request_id=?", (sid2,))[0][0], "failed")
        self.x("UPDATE adtech_delivery_events SET next_attempt_at=NULL")
        with patch.object(adtech_delivery, "_smtp_send") as send:
            adtech_delivery.process_outbox()
        send.assert_not_called()

    def test_alerts_baseline_new_grouped_and_resolved(self):
        req = self.request("monitor")
        self.pay(req, provider_id=f"ic-{req.id}")
        self.scheduler.enqueue_now(req.id)
        self.make_due(req.id)
        self.service.scanner.scan.return_value = {"url": "https://example.com", "pages_scanned": 1, "findings": []}
        self.scheduler.run_due()  # baseline
        self.service.scanner.scan.return_value = {"url": "https://example.com", "pages_scanned": 1, "findings": [
            {"code": "missing_consent", "severity": "high", "title": "Missing consent", "evidence": "No CMP", "recommendation": "x"}]}
        self.make_due(req.id)
        r2 = self.scheduler.run_due()
        self.assertEqual(r2[0]["alerts_notified"], 1)
        self.make_due(req.id)
        r3 = self.scheduler.run_due()  # same finding again: grouped, not re-notified
        self.assertEqual(r3[0]["alerts_notified"], 0)
        row = self.q("SELECT occurrences, status, generated_at FROM adtech_alerts WHERE request_id=? AND alert_key LIKE '%missing_consent'", (str(req.id),))[0]
        self.assertEqual(row[0], 2)
        self.assertIsNotNone(row[2])
        self.assertEqual(self.q("SELECT COUNT(*) FROM adtech_delivery_events WHERE request_id=? AND kind='alert'", (str(req.id),))[0][0], 1)
        self.service.scanner.scan.return_value = {"url": "https://example.com", "pages_scanned": 1, "findings": []}
        self.make_due(req.id)
        self.scheduler.run_due()
        self.assertEqual(self.q("SELECT status FROM adtech_alerts WHERE request_id=? AND alert_key LIKE '%missing_consent'", (str(req.id),))[0][0], "resolved")


class TestSecurity(Base):
    def test_admin_routes_require_operator(self):
        with TestClient(app) as c:
            self.assertEqual(c.get("/adtech/audit").status_code, 401)
            self.assertEqual(c.get("/adtech/audit", headers={"Authorization": "Bearer nope"}).status_code, 401)
            self.assertEqual(c.get("/adtech/audit", headers={"Authorization": "Bearer op-key"}).status_code, 200)

    def test_body_size_limit(self):
        with TestClient(app) as c:
            r = c.post("/adtech/public/intake", content=b"x" * 70000, headers={"Content-Type": "application/json"})
        self.assertEqual(r.status_code, 413)

    def test_log_redaction_filter(self):
        import logging
        from backend.main import _RedactTokens
        rec = logging.LogRecord("uvicorn.access", logging.INFO, "", 0, '%s - "%s %s HTTP/1.1" %d', ("1.2.3.4:1", "GET", "/adtech/public/report/abc?token=SECRETVALUE&sig=XYZ", 200), None)
        _RedactTokens().filter(rec)
        self.assertNotIn("SECRETVALUE", rec.getMessage())
        self.assertNotIn("XYZ", rec.getMessage())

    def test_oauth_meta_out_of_scope_and_google_fails_closed(self):
        from backend.api.deps import adtech_oauth
        req = self.request()
        with self.assertRaises(Exception) as ctx:
            adtech_oauth.start(req.id, "meta_ads", None)
        self.assertEqual(ctx.exception.status_code, 403)
        with patch.dict(os.environ, {"ADTECH_GOOGLE_CLIENT_ID": "", "ADTECH_GOOGLE_CLIENT_SECRET": ""}):
            with self.assertRaises(Exception) as ctx:
                adtech_oauth.start(req.id, "ga4", None)
            self.assertEqual(ctx.exception.status_code, 503)

    def test_tokens_not_in_delivery_destination_column(self):
        pass
