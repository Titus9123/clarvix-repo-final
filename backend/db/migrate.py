"""Repeatable SQLite migration entry point."""

from pathlib import Path

from backend.db.database import get_connection, init_db


def migrate() -> None:
    init_db()
    root = Path(__file__).with_name("migrations")
    conn = get_connection()
    for path in sorted(root.glob("*.sql")):
        version = int(path.name.split("_", 1)[0])
        if conn.execute("SELECT 1 FROM schema_migrations WHERE version = ?", (version,)).fetchone():
            continue
        conn.executescript(path.read_text(encoding="utf-8"))
        conn.execute("INSERT OR IGNORE INTO schema_migrations(version, applied_at) VALUES (?, datetime('now'))", (version,))
        conn.commit()
    conn.close()


if __name__ == "__main__":
    migrate()
