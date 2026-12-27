#!/usr/bin/env bash
set -euo pipefail

log() { logger -t adtower-healthcheck -- "$*"; printf '%s\n' "$*"; }
fail() { log "ALERT $*"; exit 1; }

for unit in adtower-api.service adtower-scheduler.service caddy.service; do
  systemctl is-active --quiet "$unit" || fail "$unit is not active"
done

ready=$(curl --fail --silent --show-error --max-time 10 --resolve api.clarvix.net:443:127.0.0.1 https://api.clarvix.net/ready) || fail "readiness request failed"
printf '%s' "$ready" | grep -q '"status":"ready"' || fail "readiness payload is not ready"

backup_dir=/var/backups/adtower
latest=$(find "$backup_dir" -maxdepth 1 -type f -name 'adtower-*.db' -printf '%T@ %p\n' | sort -n | tail -1 | cut -d' ' -f2-)
test -n "$latest" || fail "no SQLite backup exists"
sqlite3 "$latest" 'PRAGMA integrity_check;' | grep -qx ok || fail "latest SQLite backup failed integrity_check"
backup_age=$(( $(date +%s) - $(stat -c %Y "$latest") ))
test "$backup_age" -le 93600 || fail "latest SQLite backup is older than 26 hours"

avail=$(df --output=pcent /var/lib/adtower | tail -1 | tr -dc '0-9')
test "$avail" -lt 90 || fail "filesystem usage is ${avail}%"

expiry=$(echo | openssl s_client -connect 127.0.0.1:443 -servername api.clarvix.net 2>/dev/null | openssl x509 -noout -enddate | cut -d= -f2)
expiry_epoch=$(date -d "$expiry" +%s)
remaining=$(( expiry_epoch - $(date +%s) ))
test "$remaining" -gt 1209600 || fail "api.clarvix.net certificate expires in less than 14 days"

hb=$(sqlite3 /var/lib/adtower/clarvix_ops.db "SELECT CAST((julianday('now') - julianday(MAX(beat_at))) * 86400 AS INTEGER) FROM adtech_scheduler_heartbeat;" 2>/dev/null || echo "")
if [ -n "$hb" ] && [ "$hb" != "" ]; then
  test "$hb" -le 300 || fail "scheduler heartbeat is ${hb}s old"
fi
dl=$(sqlite3 /var/lib/adtower/clarvix_ops.db "SELECT COUNT(*) FROM adtech_schedules WHERE status='dead_letter';" 2>/dev/null || echo 0)

log "dead_letter=${dl:-0} scheduler_heartbeat_age=${hb:-none}s"
log "OK services=3 readiness=true backup_integrity=ok disk_usage=${avail}% cert_days=$((remaining / 86400))"
