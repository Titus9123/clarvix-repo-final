import hashlib
import hmac
import json
import os
import secrets
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from uuid import UUID, uuid4

from backend.core.errors import AppError
from backend.db.database import get_connection

PLANS = {"public_scan", "verify_lite", "monitor", "control_tower"}
PAID_PLANS = {"verify_lite", "monitor", "control_tower"}
RECURRING_PLANS = {"monitor", "control_tower"}
CURRENCIES = {"USD", "ILS"}
PERIOD_DAYS = 30

# Published Clarvix AdWatch prices (minor units) and the matching real iCount paypages.
DEFAULT_PRICES = {
    ("verify_lite", "USD"): 14900, ("monitor", "USD"): 12900, ("control_tower", "USD"): 34900,
    ("verify_lite", "ILS"): 55000, ("monitor", "ILS"): 45000, ("control_tower", "ILS"): 125000,
}
DEFAULT_PAYPAGES = {
    ("verify_lite", "USD"): "43", ("monitor", "USD"): "48", ("control_tower", "USD"): "52",
    ("verify_lite", "ILS"): "57", ("monitor", "ILS"): "62", ("control_tower", "ILS"): "67",
}
ICOUNT_API = "https://api.icount.co.il/api/v3.php"


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _iso(dt: datetime | None = None) -> str:
    return (dt or _now()).isoformat()


def price_minor(plan: str, currency: str) -> int:
    if plan not in PLANS:
        raise AppError("invalid_plan", "Unknown AdTower plan", 422)
    if plan == "public_scan":
        return 0
    override = os.getenv(f"ADTECH_PRICE_{plan.upper()}_{currency}_MINOR", "").strip()
    if not override and currency == "ILS":
        override = os.getenv(f"ADTECH_PRICE_{plan.upper()}_MINOR", "").strip()
    if override:
        if not override.isdigit():
            raise AppError("payment_not_configured", "Payment pricing is not configured", 503)
        return int(override)
    return DEFAULT_PRICES[(plan, currency)]


def _paypage(plan: str, currency: str) -> int:
    value = os.getenv(f"ADTECH_ICOUNT_PAYPAGE_{plan.upper()}_{currency}", "").strip() or DEFAULT_PAYPAGES[(plan, currency)]
    return int(value) if value.isdigit() else 0


def _icount_token() -> str:
    return os.getenv("ADTECH_ICOUNT_API_TOKEN", "").strip() or os.getenv("ICOUNT_API_TOKEN", "").strip()


def icount_configured() -> bool:
    return bool(_icount_token())


def _hash_secret(secret: str) -> str:
    return hashlib.sha256(("adtower-icount-ipn:" + str(secret or "")).encode()).hexdigest()


def _public_base() -> str:
    return os.getenv("ADTECH_PUBLIC_BASE_URL", "https://api.clarvix.net").rstrip("/")


def _generate_sale(plan: str, currency: str, amount_minor: int, payment_id: str, secret: str, email: str, name: str, lang: str) -> str:
    token = _icount_token()
    page = _paypage(plan, currency)
    if not token or not page:
        raise AppError("payment_not_configured", "iCount checkout is not configured", 503)
    amount = float(Decimal(amount_minor) / Decimal(100))
    label = f"Clarvix AdWatch {plan.replace('_', ' ').title()}"
    base = _public_base()
    landing = "https://clarvix.net/adtech-ai-he" if lang == "he" else ("https://clarvix.net/adtech-ai-es" if lang == "es" else "https://clarvix.net/adtech-ai")
    payload = {
        "paypage_id": page,
        "currency_code": currency,
        "items": [{"description": label, "description_en": label, "unitprice": amount, "unitprice_incl": amount, "quantity": 1}],
        "client_name": (name or email or "Clarvix AdWatch client")[:100],
        "email": email,
        "page_lang": "he" if lang == "he" else "en",
        "success_url": f"{landing}?pay=success",
        "failure_url": f"{landing}?pay=failed",
        "cancel_url": f"{landing}?pay=cancel",
        "ipn_url": f"{base}/adtech/public/payments/icount/ipn?pid={payment_id}&sig={secret}",
    }
    req = urllib.request.Request(
        f"{ICOUNT_API}/paypage/generate_sale", data=json.dumps(payload).encode(), method="POST",
        headers={"Authorization": "Bearer " + token, "Content-Type": "application/json", "Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode())
    except (urllib.error.URLError, TimeoutError, ValueError, OSError) as exc:
        raise AppError("payment_provider_unavailable", "iCount could not be contacted", 502) from exc
    url = str(data.get("sale_url") or "") if isinstance(data, dict) else ""
    if not isinstance(data, dict) or not data.get("status") or not url.startswith("https://"):
        raise AppError("payment_provider_unavailable", "iCount did not return a checkout", 502)
    return url


def _event(conn, request_id: str, event: str, payment_id: str | None = None, detail: str | None = None) -> None:
    conn.execute(
        "INSERT INTO adtech_subscription_events (id, request_id, event, payment_id, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        (str(uuid4()), request_id, event, payment_id, detail, _iso()),
    )


class AdTechPaymentService:
    def create(self, request_id: UUID, plan: str, currency: str | None = None, kind: str = "initial") -> dict:
        if plan not in PLANS:
            raise AppError("invalid_plan", "Unknown AdTower plan", 422)
        conn = get_connection()
        row = conn.execute("SELECT input_payload, client_name FROM service_requests WHERE id = ? AND service_type = 'adtech_control_tower'", (str(request_id),)).fetchone()
        if not row:
            conn.close()
            raise AppError("request_not_found", "AdTower request not found", 404)
        payload = json.loads(row[0])
        requested_plan = payload.get("plan")
        if requested_plan and requested_plan != plan:
            conn.close()
            raise AppError("payment_plan_mismatch", "Payment plan does not match the request", 409)
        lang = str(payload.get("lang", "en")).lower()
        currency = (currency or ("ILS" if lang == "he" else "USD")).upper()
        if currency not in CURRENCIES:
            conn.close()
            raise AppError("invalid_currency", "Currency must be USD or ILS", 422)
        amount = price_minor(plan, currency)
        existing = conn.execute(
            "SELECT id, status, checkout_url, amount_minor, currency FROM adtech_payments WHERE request_id = ? AND plan = ? AND kind = ? AND status IN ('pending', 'paid') ORDER BY created_at DESC LIMIT 1",
            (str(request_id), plan, kind),
        ).fetchone()
        if existing and (existing[1] == "paid" or existing[2] or amount == 0):
            conn.close()
            return {"payment_id": existing[0], "status": existing[1], "checkout_url": existing[2], "amount_minor": existing[3], "currency": existing[4]}
        provider = os.getenv("ADTECH_PAYMENT_PROVIDER", "icount").strip().lower()
        if provider != "icount":
            conn.close()
            raise AppError("payment_provider_not_supported", "Only the configured iCount adapter is supported", 503)
        payment_id = str(uuid4())
        now = _iso()
        if amount == 0:
            conn.execute(
                "INSERT INTO adtech_payments (id, request_id, plan, amount_minor, currency, provider, status, checkout_url, created_at, updated_at, paid_at, kind) VALUES (?, ?, ?, 0, ?, ?, 'paid', NULL, ?, ?, ?, ?)",
                (payment_id, str(request_id), plan, currency, provider, now, now, now, kind),
            )
            conn.commit(); conn.close()
            return {"payment_id": payment_id, "status": "paid", "checkout_url": None, "amount_minor": 0, "currency": currency}
        if not icount_configured():
            conn.close()
            raise AppError("payment_not_configured", "iCount checkout is not configured", 503)
        secret = secrets.token_urlsafe(32)
        conn.close()
        checkout_url = _generate_sale(plan, currency, amount, payment_id, secret, str(payload.get("email", "")), str(row[1] or ""), lang)
        conn = get_connection()
        conn.execute(
            "INSERT INTO adtech_payments (id, request_id, plan, amount_minor, currency, provider, status, checkout_url, created_at, updated_at, paid_at, ipn_secret_hash, kind) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, NULL, ?, ?)",
            (payment_id, str(request_id), plan, amount, currency, provider, checkout_url, now, now, _hash_secret(secret), kind),
        )
        if kind == "initial":
            conn.execute(
                "INSERT OR IGNORE INTO adtech_subscriptions (request_id, plan, currency, status, created_at, updated_at) VALUES (?, ?, ?, 'pending', ?, ?)",
                (str(request_id), plan, currency, now, now),
            )
        _event(conn, str(request_id), "checkout_created" if kind == "initial" else "renewal_checkout_created", payment_id, f"{plan}/{currency}/{amount}")
        conn.commit(); conn.close()
        return {"payment_id": payment_id, "status": "pending", "checkout_url": checkout_url, "amount_minor": amount, "currency": currency}

    # ---- settlement shared by the signed webhook and the iCount IPN ----
    def _settle(self, payment_id: str, provider_payment_id: str, status: str, amount_minor: int | None, currency: str | None, plan: str | None) -> dict:
        if status not in {"paid", "failed", "cancelled"}:
            raise AppError("invalid_payment_status", "Unsupported payment status", 422)
        conn = get_connection()
        try:
            conn.execute("BEGIN IMMEDIATE")
            row = conn.execute("SELECT request_id, plan, amount_minor, currency, status, provider_payment_id, kind FROM adtech_payments WHERE id = ?", (payment_id,)).fetchone()
            if not row:
                raise AppError("payment_not_found", "Payment not found", 404)
            request_id, db_plan, db_amount, db_currency, db_status, db_provider_id, kind = row
            if plan is not None and plan != db_plan:
                raise AppError("payment_plan_mismatch", "Payment plan mismatch", 409)
            if amount_minor is not None and db_amount != amount_minor:
                raise AppError("payment_amount_mismatch", "Payment amount mismatch", 409)
            if currency is not None and db_currency != currency.upper():
                raise AppError("payment_currency_mismatch", "Payment currency mismatch", 409)
            other = conn.execute("SELECT id FROM adtech_payments WHERE provider_payment_id = ? AND id != ?", (provider_payment_id, payment_id)).fetchone()
            if other:
                raise AppError("payment_provider_id_reused", "Payment provider reference is already linked", 409)
            if db_provider_id and db_provider_id != provider_payment_id and db_status == "paid":
                raise AppError("payment_already_used", "Payment was already settled by another provider reference", 409)
            if db_status == "paid":
                if status == "paid":
                    conn.commit()
                    return {"payment_id": payment_id, "request_id": request_id, "status": "paid", "activated": False, "duplicate": True}
                raise AppError("payment_already_paid", "A paid payment cannot be downgraded by webhook", 409)
            now = _now()
            conn.execute(
                "UPDATE adtech_payments SET provider_payment_id = ?, status = ?, updated_at = ?, paid_at = COALESCE(?, paid_at) WHERE id = ?",
                (provider_payment_id, status, _iso(now), _iso(now) if status == "paid" else None, payment_id),
            )
            activated = False
            if status == "paid":
                activated = self._activate_subscription(conn, request_id, db_plan, db_currency, payment_id, now)
            else:
                self._record_failure(conn, request_id, db_plan, payment_id, status)
            conn.commit()
            return {"payment_id": payment_id, "request_id": request_id, "status": status, "activated": activated, "duplicate": False}
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    @staticmethod
    def _activate_subscription(conn, request_id: str, plan: str, currency: str, payment_id: str, now: datetime) -> bool:
        sub = conn.execute("SELECT status, current_period_end FROM adtech_subscriptions WHERE request_id = ?", (request_id,)).fetchone()
        recurring = plan in RECURRING_PLANS
        if sub and sub[0] in {"active", "past_due", "expired"} and sub[1]:
            base = max(now, datetime.fromisoformat(sub[1])) if recurring else now
            end = base + timedelta(days=PERIOD_DAYS) if recurring else None
            conn.execute(
                "UPDATE adtech_subscriptions SET status='active', current_period_start=?, current_period_end=?, next_renewal_at=?, cancel_at_period_end=0, cancelled_at=NULL, last_payment_id=?, updated_at=? WHERE request_id=?",
                (_iso(base), _iso(end) if end else None, _iso(end) if end else None, payment_id, _iso(now), request_id),
            )
            _event(conn, request_id, "renewed", payment_id, plan)
            conn.execute("UPDATE adtech_schedules SET status='active', updated_at=? WHERE request_id=? AND status IN ('paused','expired','cancelled','past_due')", (_iso(now), request_id))
            return False
        end = now + timedelta(days=PERIOD_DAYS) if recurring else None
        conn.execute(
            """INSERT INTO adtech_subscriptions (request_id, plan, currency, status, started_at, current_period_start, current_period_end, next_renewal_at, last_payment_id, created_at, updated_at)
               VALUES (?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(request_id) DO UPDATE SET status='active', plan=excluded.plan, currency=excluded.currency, started_at=excluded.started_at,
                 current_period_start=excluded.current_period_start, current_period_end=excluded.current_period_end, next_renewal_at=excluded.next_renewal_at,
                 last_payment_id=excluded.last_payment_id, updated_at=excluded.updated_at""",
            (request_id, plan, currency, _iso(now), _iso(now), _iso(end) if end else None, _iso(end) if end else None, payment_id, _iso(now), _iso(now)),
        )
        _event(conn, request_id, "activated", payment_id, plan)
        return True

    @staticmethod
    def _record_failure(conn, request_id: str, plan: str, payment_id: str, status: str) -> None:
        now = _iso()
        if status == "cancelled":
            conn.execute("UPDATE adtech_subscriptions SET status='cancelled', cancelled_at=?, updated_at=? WHERE request_id=?", (now, now, request_id))
            conn.execute("UPDATE adtech_schedules SET status='cancelled', lease_until=NULL, updated_at=? WHERE request_id=?", (now, request_id))
            _event(conn, request_id, "cancelled", payment_id, plan)
        else:
            conn.execute("UPDATE adtech_subscriptions SET status='past_due', updated_at=? WHERE request_id=? AND status != 'cancelled'", (now, request_id))
            conn.execute("UPDATE adtech_schedules SET status='past_due', lease_until=NULL, updated_at=? WHERE request_id=? AND status NOT IN ('cancelled')", (now, request_id))
            _event(conn, request_id, "payment_failed", payment_id, plan)

    def apply_webhook(self, payment_id: UUID, provider_payment_id: str, status: str, amount_minor: int, currency: str, signature: str, plan: str | None = None) -> dict:
        """Operator/integration webhook signed with HMAC-SHA256. Fails closed without the secret."""
        secret = os.getenv("ADTECH_ICOUNT_WEBHOOK_SECRET", "").strip()
        if not secret:
            raise AppError("payment_webhook_not_configured", "Payment webhook verification is not configured", 503)
        raw = f"{payment_id}|{provider_payment_id}|{status}|{amount_minor}|{currency.upper()}"
        if plan is not None:
            raw += f"|{plan}"
        expected = hmac.new(secret.encode(), raw.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, signature or ""):
            raise AppError("invalid_payment_signature", "Invalid payment signature", 401)
        return self._settle(str(payment_id), provider_payment_id, status, amount_minor, currency, plan)

    def apply_icount_ipn(self, payment_id: str, sig: str, data: dict) -> dict:
        """iCount IPN. iCount does not HMAC-sign IPNs; authenticity is the per-checkout secret
        embedded in the ipn_url we registered through the authenticated iCount API."""
        if not icount_configured():
            raise AppError("payment_not_configured", "iCount is not configured", 503)
        try:
            pid = str(UUID(str(payment_id)))
        except ValueError:
            raise AppError("invalid_payment_signature", "Invalid IPN authentication", 401)
        conn = get_connection()
        row = conn.execute("SELECT ipn_secret_hash, amount_minor, currency FROM adtech_payments WHERE id = ?", (pid,)).fetchone()
        conn.close()
        if not row or not row[0] or not sig or not hmac.compare_digest(_hash_secret(sig), str(row[0])):
            raise AppError("invalid_payment_signature", "Invalid IPN authentication", 401)
        failed = str(data.get("status", "")).strip().lower() in ("0", "false", "failed", "fail", "error", "declined")
        amount = None
        for key in ("sum", "cc_total", "total_paid", "totalsum", "total", "amount"):
            value = data.get(key)
            if value in (None, ""):
                continue
            try:
                amount = Decimal(str(value).replace(",", ""))
                break
            except InvalidOperation:
                continue
        provider_payment_id = ""
        for key in ("confirmation_code", "docnum", "invoice_docnum", "receipt_docnum", "sale_id", "transaction_id", "cc_deal_id"):
            if str(data.get(key) or "").strip():
                provider_payment_id = f"{key}:{str(data.get(key)).strip()}"
                break
        currency = str(data.get("currency_code") or data.get("currency") or "").strip().upper() or None
        if currency and currency.isdigit():
            currency = {"2": "USD", "5": "ILS"}.get(currency)
        if failed:
            return self._settle(pid, provider_payment_id or f"failed:{pid}:{_iso()}", "failed", None, None, None)
        if amount is None:
            raise AppError("payment_amount_missing", "IPN did not include an amount", 422)
        if not provider_payment_id:
            raise AppError("payment_provider_id_missing", "IPN did not include a provider payment reference", 422)
        amount_minor = int((amount * 100).quantize(Decimal("1")))
        return self._settle(pid, provider_payment_id, "paid", amount_minor, currency, None)

    def get(self, payment_id: UUID) -> dict:
        conn = get_connection()
        row = conn.execute("SELECT id, request_id, plan, amount_minor, currency, provider, status, checkout_url, created_at, updated_at, paid_at, kind FROM adtech_payments WHERE id = ?", (str(payment_id),)).fetchone()
        conn.close()
        if not row:
            raise AppError("payment_not_found", "Payment not found", 404)
        keys = ("payment_id", "request_id", "plan", "amount_minor", "currency", "provider", "status", "checkout_url", "created_at", "updated_at", "paid_at", "kind")
        return dict(zip(keys, row))

    def subscription(self, request_id: UUID) -> dict:
        conn = get_connection()
        row = conn.execute("SELECT request_id, plan, currency, status, started_at, current_period_start, current_period_end, next_renewal_at, cancel_at_period_end, cancelled_at FROM adtech_subscriptions WHERE request_id = ?", (str(request_id),)).fetchone()
        events = conn.execute("SELECT event, payment_id, detail, created_at FROM adtech_subscription_events WHERE request_id = ? ORDER BY created_at", (str(request_id),)).fetchall()
        conn.close()
        if not row:
            raise AppError("subscription_not_found", "No subscription exists for this request", 404)
        keys = ("request_id", "plan", "currency", "status", "started_at", "current_period_start", "current_period_end", "next_renewal_at", "cancel_at_period_end", "cancelled_at")
        return {**dict(zip(keys, row)), "events": [dict(zip(("event", "payment_id", "detail", "created_at"), e)) for e in events]}

    def cancel(self, request_id: UUID, at_period_end: bool = False) -> dict:
        conn = get_connection()
        now = _iso()
        sub = conn.execute("SELECT status FROM adtech_subscriptions WHERE request_id = ?", (str(request_id),)).fetchone()
        if not sub:
            conn.close()
            raise AppError("subscription_not_found", "No subscription exists for this request", 404)
        if at_period_end:
            conn.execute("UPDATE adtech_subscriptions SET cancel_at_period_end=1, updated_at=? WHERE request_id=?", (now, str(request_id)))
            _event(conn, str(request_id), "cancel_scheduled")
        else:
            conn.execute("UPDATE adtech_subscriptions SET status='cancelled', cancelled_at=?, updated_at=? WHERE request_id=?", (now, now, str(request_id)))
            conn.execute("UPDATE adtech_schedules SET status='cancelled', lease_until=NULL, updated_at=? WHERE request_id=?", (now, str(request_id)))
            _event(conn, str(request_id), "cancelled")
        conn.commit(); conn.close()
        return self.subscription(request_id)
