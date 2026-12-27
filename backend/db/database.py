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
    conn.commit()
    cur.execute("INSERT OR IGNORE INTO schema_migrations(version, applied_at) VALUES (1, datetime('now'))")
    conn.commit()
    conn.close()
