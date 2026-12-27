# AdTower operations

These files are deployment templates. Replace `/opt/adtower` with the checkout path on the target host and install the environment file outside Git.

## Install

```bash
sudo useradd --system --home /var/lib/adtower --shell /usr/sbin/nologin adtower || true
sudo install -d -o adtower -g adtower /var/lib/adtower /var/backups/adtower
sudo install -m 0640 -o root -g adtower .env.example /etc/adtower/adtower.env
sudo systemctl daemon-reload
sudo systemctl enable --now adtower-api adtower-scheduler
```

Set a real operator key in `/etc/adtower/adtower.env` on the host. Do not place it in Git, chat, logs, or test fixtures.

## Checks

```bash
curl -fsS https://api.clarvix.net/health
curl -fsS https://api.clarvix.net/ready
systemctl status adtower-api adtower-scheduler
systemctl status adtower-backup.timer adtower-healthcheck.timer
```

`adtower-healthcheck.timer` runs every 15 minutes. It checks API readiness, all three services, backup integrity/freshness, filesystem usage, and the public certificate window. Failures are written to `journald` with tag `adtower-healthcheck` and make the service invocation fail for external monitoring to collect.

See `CONNECTIONS.md` for the read-only connection contract. Google and Meta remain deliberately disabled.

## Backup and restore

The installed host runs a daily `adtower-backup.timer` at approximately 02:15 UTC with a bounded random delay. Backups are retained for 14 days and each file is checked with `PRAGMA integrity_check`.

```bash
sudo systemctl start adtower-backup.service
sudo systemctl list-timers adtower-backup.timer
sudo /opt/adtower/ops/restore_sqlite.sh /var/backups/adtower/FILE.db
```

Restore is a maintenance operation: stop API and scheduler, restore, run `PRAGMA integrity_check`, then start both services. For a rehearsal, restore into a temporary copy instead of replacing `/var/lib/adtower/clarvix_ops.db`.
