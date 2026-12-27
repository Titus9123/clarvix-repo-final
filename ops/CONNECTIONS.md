# AdTower connection readiness

The API is ready to accept operator-managed, read-only connection references. It never stores OAuth access tokens or client secrets in SQLite.

## Connection contract

- Operator routes require `Authorization: Bearer [REDACTED]` supplied at runtime; no bearer value is documented or stored here.
- Register a connection at `POST /adtech/requests/{request_id}/connections`.
- `provider` values: `ga4`, `search_console`, `gtm`, `meta_ads`.
- `external_account_ref` is a non-secret provider account/property identifier.
- `secret_ref` is a vault reference such as `vault://oauth/provider/account`; it is not a token.
- The API enforces read-only permissions and rejects token-shaped values.
- OAuth state is single-use, expires after 10 minutes, and uses PKCE.

## Deliberate activation boundary

Google and Meta are intentionally **not activated** in this deployment. Their client credentials, redirect URI, provider calls, and connection records must remain absent until the owner explicitly authorizes each provider. No values are included in this repository or `/etc/adtower/adtower.env`.

The supported read-only mapping, when separately authorized, is:

- `ga4` → `analytics.readonly`
- `search_console` → `webmasters.readonly`
- `gtm` → `tagmanager.readonly`
- `meta_ads` → `ads_read`

Before any future activation, configure secrets through the approved secret store, verify the exact HTTPS redirect URI, perform a provider-side read-only verification, and confirm that the resulting response contains no token. Do not put credentials in Git, Telegram, URLs, logs, SQLite, or test fixtures.

## Current readiness checks

```bash
curl -fsS https://api.clarvix.net/health
curl -fsS https://api.clarvix.net/ready
systemctl is-active adtower-api adtower-scheduler caddy
systemctl is-active adtower-backup.timer adtower-healthcheck.timer
```
