import os
import sqlite3
from pathlib import Path


DB_PATH = Path(os.getenv("ADTOWER_DATABASE_PATH", Path(__file__).resolve().parent / "clarvix_ops.db"))


def get_connection() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=30)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA busy_timeout = 30000")
    conn.execute("PRAGMA journal_mode = WAL")
    return conn


def init_db() -> None:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)")

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS service_requests (
            id TEXT PRIMARY KEY,
            service_type TEXT NOT NULL,
            status TEXT NOT NULL,
            client_name TEXT NOT NULL,
            website_url TEXT,
            business_description TEXT NOT NULL,
            revenue_model TEXT NOT NULL,
            main_concern TEXT NOT NULL,
            input_payload TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS workflow_runs (
            id TEXT PRIMARY KEY,
            request_id TEXT NOT NULL,
            service_type TEXT NOT NULL,
            run_status TEXT NOT NULL,
            run_input TEXT NOT NULL,
            run_output TEXT NOT NULL,
            error_message TEXT,
            started_at TEXT NOT NULL,
            finished_at TEXT,
            FOREIGN KEY(request_id) REFERENCES service_requests(id)
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS reports (
            id TEXT PRIMARY KEY,
            request_id TEXT NOT NULL,
            run_id TEXT NOT NULL,
            service_type TEXT NOT NULL,
            report_json TEXT NOT NULL,
            report_markdown TEXT NOT NULL,
            version INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY(request_id) REFERENCES service_requests(id),
            FOREIGN KEY(run_id) REFERENCES workflow_runs(id)
        )
        """
    )
    cur.execute(
        """
        CREATE UNIQUE INDEX IF NOT EXISTS idx_reports_run_id_unique
        ON reports(run_id)
        """
    )

    cur.execute("""
        CREATE TABLE IF NOT EXISTS adtech_connections (
            id TEXT PRIMARY KEY, request_id TEXT NOT NULL, provider TEXT NOT NULL,
            external_account_ref TEXT NOT NULL, permissions TEXT NOT NULL,
            secret_ref TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL,
            FOREIGN KEY(request_id) REFERENCES service_requests(id)
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS adtech_monitor_runs (
            id TEXT PRIMARY KEY, request_id TEXT NOT NULL, run_id TEXT NOT NULL,
            cadence TEXT NOT NULL, result_json TEXT NOT NULL, created_at TEXT NOT NULL,
            FOREIGN KEY(request_id) REFERENCES service_requests(id)
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS adtech_schedules (
            id TEXT PRIMARY KEY, request_id TEXT NOT NULL UNIQUE,
            cadence TEXT NOT NULL, next_run_at TEXT NOT NULL,
            last_run_at TEXT, status TEXT NOT NULL, lease_until TEXT,
            created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
            FOREIGN KEY(request_id) REFERENCES service_requests(id)
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS adtech_oauth_states (
            state_hash TEXT PRIMARY KEY, request_id TEXT NOT NULL, provider TEXT NOT NULL,
            code_verifier TEXT NOT NULL, redirect_uri TEXT NOT NULL,
            expires_at TEXT NOT NULL, created_at TEXT NOT NULL,
            FOREIGN KEY(request_id) REFERENCES service_requests(id)
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS adtech_alerts (
            id TEXT PRIMARY KEY, request_id TEXT NOT NULL, monitor_run_id TEXT NOT NULL,
            alert_key TEXT NOT NULL, severity TEXT NOT NULL, title TEXT NOT NULL,
            evidence TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open',
            assigned_to TEXT, resolution_note TEXT, created_at TEXT NOT NULL,
            resolved_at TEXT, UNIQUE(request_id, alert_key),
            FOREIGN KEY(request_id) REFERENCES service_requests(id)
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS adtech_review_items (
            id TEXT PRIMARY KEY, request_id TEXT NOT NULL, run_id TEXT NOT NULL,
            alert_id TEXT, status TEXT NOT NULL DEFAULT 'pending', assigned_to TEXT,
            comment TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
            FOREIGN KEY(request_id) REFERENCES service_requests(id)
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS adtech_entities (
            id TEXT PRIMARY KEY, request_id TEXT NOT NULL, entity_type TEXT NOT NULL,
            name TEXT NOT NULL, parent_id TEXT, metadata_json TEXT NOT NULL,
            created_at TEXT NOT NULL, UNIQUE(request_id, entity_type, name)
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS adtech_public_report_tokens (
            token_hash TEXT PRIMARY KEY, request_id TEXT NOT NULL,
            expires_at TEXT NOT NULL, consumed_at TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY(request_id) REFERENCES service_requests(id)
        )
    """)

    # Operational safeguards are additive so existing SQLite databases can be
    # upgraded in place without losing requests or reports.
    for statement in (
        "ALTER TABLE adtech_schedules ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE adtech_schedules ADD COLUMN max_attempts INTEGER NOT NULL DEFAULT 3",
        "ALTER TABLE adtech_schedules ADD COLUMN last_error TEXT",
        "ALTER TABLE adtech_public_report_tokens ADD COLUMN token_ciphertext TEXT",
    ):
        try:
            cur.execute(statement)
        except sqlite3.OperationalError as exc:
            if "duplicate column name" not in str(exc).lower():
                raise
    cur.execute("""
        CREATE TABLE IF NOT EXISTS adtech_intake_idempotency (
            key_hash TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, response_json TEXT NOT NULL,
            created_at TEXT NOT NULL, expires_at TEXT NOT NULL
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS adtech_rate_limits (
            subject_hash TEXT PRIMARY KEY, window_started_at TEXT NOT NULL,
            request_count INTEGER NOT NULL DEFAULT 0
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS adtech_delivery_events (
            id TEXT PRIMARY KEY, request_id TEXT NOT NULL, channel TEXT NOT NULL,
            destination_hash TEXT NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
            last_error TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
            FOREIGN KEY(request_id) REFERENCES service_requests(id)
        )
    """)
    cur.execute("""
    CREATE TABLE IF NOT EXISTS adtech_payments (
        id TEXT PRIMARY KEY, request_id TEXT NOT NULL, plan TEXT NOT NULL,
        amount_minor INTEGER NOT NULL, currency TEXT NOT NULL, provider TEXT NOT NULL,
        provider_payment_id TEXT UNIQUE, status TEXT NOT NULL, checkout_url TEXT,
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL, paid_at TEXT,
        FOREIGN KEY(request_id) REFERENCES service_requests(id)
    )
    """)
    # GB-82: commercial recurrence, verifiable delivery, alerts, OAuth token vault, audit.
    for statement in (
        "ALTER TABLE adtech_payments ADD COLUMN ipn_secret_hash TEXT",
        "ALTER TABLE adtech_payments ADD COLUMN kind TEXT NOT NULL DEFAULT 'initial'",
        "ALTER TABLE adtech_payments ADD COLUMN provider_sale_ref TEXT",
        "ALTER TABLE adtech_delivery_events ADD COLUMN kind TEXT NOT NULL DEFAULT 'report'",
        "ALTER TABLE adtech_delivery_events ADD COLUMN dedupe_key TEXT",
        "ALTER TABLE adtech_delivery_events ADD COLUMN next_attempt_at TEXT",
        "ALTER TABLE adtech_delivery_events ADD COLUMN accepted_at TEXT",
        "ALTER TABLE adtech_delivery_events ADD COLUMN delivered_at TEXT",
        "ALTER TABLE adtech_delivery_events ADD COLUMN provider_ref TEXT",
        "ALTER TABLE adtech_delivery_events ADD COLUMN alert_ids TEXT",
        "ALTER TABLE adtech_alerts ADD COLUMN occurrences INTEGER NOT NULL DEFAULT 1",
        "ALTER TABLE adtech_alerts ADD COLUMN last_seen_at TEXT",
        "ALTER TABLE adtech_alerts ADD COLUMN generated_at TEXT",
        "ALTER TABLE adtech_alerts ADD COLUMN delivered_at TEXT",
        "ALTER TABLE adtech_alerts ADD COLUMN delivery_status TEXT NOT NULL DEFAULT 'pending'",
        "ALTER TABLE adtech_schedules ADD COLUMN started_at TEXT",
        "ALTER TABLE adtech_schedules ADD COLUMN lease_owner TEXT",
    ):
        try:
            cur.execute(statement)
        except sqlite3.OperationalError as exc:
            if "duplicate column name" not in str(exc).lower():
                raise
    cur.executescript("""
        CREATE TABLE IF NOT EXISTS adtech_subscriptions (
            request_id TEXT PRIMARY KEY, plan TEXT NOT NULL, currency TEXT NOT NULL,
            status TEXT NOT NULL, started_at TEXT, current_period_start TEXT, current_period_end TEXT,
            next_renewal_at TEXT, cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
            cancelled_at TEXT, last_payment_id TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
            FOREIGN KEY(request_id) REFERENCES service_requests(id)
        );
        CREATE TABLE IF NOT EXISTS adtech_subscription_events (
            id TEXT PRIMARY KEY, request_id TEXT NOT NULL, event TEXT NOT NULL,
            payment_id TEXT, detail TEXT, created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_adtech_subscription_events_request ON adtech_subscription_events(request_id, created_at);
        CREATE TABLE IF NOT EXISTS adtech_schedule_attempts (
            id TEXT PRIMARY KEY, schedule_id TEXT NOT NULL, request_id TEXT NOT NULL,
            due_at TEXT NOT NULL, owner TEXT, attempt INTEGER NOT NULL, outcome TEXT NOT NULL,
            error TEXT, run_id TEXT, started_at TEXT NOT NULL, finished_at TEXT,
            UNIQUE(schedule_id, due_at, attempt)
        );
        CREATE UNIQUE INDEX IF NOT EXISTS idx_adtech_delivery_dedupe ON adtech_delivery_events(dedupe_key) WHERE dedupe_key IS NOT NULL;
        CREATE TABLE IF NOT EXISTS adtech_oauth_tokens (
            id TEXT PRIMARY KEY, request_id TEXT NOT NULL, provider TEXT NOT NULL,
            external_account_ref TEXT NOT NULL, access_ciphertext TEXT, refresh_ciphertext TEXT,
            key_version INTEGER NOT NULL DEFAULT 1, scopes TEXT NOT NULL, expires_at TEXT,
            status TEXT NOT NULL, last_error TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
            revoked_at TEXT, UNIQUE(request_id, provider, external_account_ref),
            FOREIGN KEY(request_id) REFERENCES service_requests(id)
        );
        CREATE TABLE IF NOT EXISTS adtech_admin_audit (
            id TEXT PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT,
            result TEXT NOT NULL, client_ip TEXT, created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS adtech_scheduler_heartbeat (
            owner TEXT PRIMARY KEY, beat_at TEXT NOT NULL, started_at TEXT NOT NULL
        );
    """)
    conn.commit()
    cur.execute("INSERT OR IGNORE INTO schema_migrations(version, applied_at) VALUES (1, datetime('now'))")
    conn.commit()
    conn.close()
