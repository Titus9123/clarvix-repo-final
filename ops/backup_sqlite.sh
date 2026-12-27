#!/usr/bin/env bash
set -euo pipefail
DB_PATH="${ADTOWER_DATABASE_PATH:-/var/lib/adtower/clarvix_ops.db}"
BACKUP_DIR="${ADTOWER_BACKUP_DIR:-/var/backups/adtower}"
mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="$BACKUP_DIR/adtower-$STAMP.db"
sqlite3 "$DB_PATH" ".backup '$OUT'"
test "$(sqlite3 "$OUT" 'PRAGMA integrity_check;')" = ok
find "$BACKUP_DIR" -type f -name 'adtower-*.db' -mtime +14 -delete
printf '%s\n' "$OUT"
