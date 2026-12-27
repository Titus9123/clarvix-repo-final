#!/usr/bin/env bash
set -euo pipefail
if [[ $# -ne 1 || ! -f "$1" ]]; then
  echo "usage: $0 /path/to/backup.db" >&2
  exit 2
fi
DB_PATH="${ADTOWER_DATABASE_PATH:-/var/lib/adtower/clarvix_ops.db}"
TMP="${DB_PATH}.restore.$$"
sqlite3 "$1" 'PRAGMA integrity_check;' | grep -qx ok
sqlite3 "$1" ".backup '$TMP'"
chown --reference="$DB_PATH" "$TMP" 2>/dev/null || true
mv "$TMP" "$DB_PATH"
printf 'restored %s\n' "$DB_PATH"
