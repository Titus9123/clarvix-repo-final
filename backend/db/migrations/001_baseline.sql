-- Baseline marker for the schema created by backend.db.database.init_db.
-- Future changes must be additive, numbered, and applied before API startup.
INSERT OR IGNORE INTO schema_migrations(version, applied_at)
VALUES (1, datetime('now'));
