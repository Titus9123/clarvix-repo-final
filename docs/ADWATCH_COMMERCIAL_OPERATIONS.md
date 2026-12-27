# Clarvix AdWatch — commercial and operational baseline

Status: launch baseline for services delivered outside Google and Meta.

## What is sold now

- **Public Scan — $0:** public website and funnel scan, followed by human review and a PDF when the scan completes.
- **Verify Lite — $149 one-time:** a managed audit with human review and a prioritized remediation report. It is not self-service OAuth.
- **Revenue Leak Monitor — $129/month:** managed pilot or managed recurring service with an agreed cadence and human-reviewed findings.
- **Control Tower — $349/month:** managed agency service, with scope, client count, cadence, access, and delivery agreed before activation.

The public intake accepts only public website information, contact details, plan selection, language, and notes. It must not receive passwords, tokens, API keys, or private account access.

## Delivery and support

- A public scan is accepted asynchronously with HTTP `202` and receives a `scan_id`.
- The current operational path is `queued` → processing → `needs_review` → PDF delivery.
- The PDF link is reusable until its stated `expires_at` (currently 24 hours for public scans). Expired public scan records and derived artifacts are eligible for cleanup.
- Report delivery is through the public report link. There is no automatic email or WhatsApp delivery in this launch baseline.
- Support is human-operated through the published Clarvix contact channels during the agreed service window. The public scan does not promise instant response or continuous monitoring.
- If a report needs correction, the operator records the request and issues a corrected report or explains the evidence limitation.

## Payments, cancellation, and refunds

- Paid offers use the published iCount checkout links or an operator-issued payment arrangement.
- Payment does not silently activate Google, Meta, OAuth, pixels, campaigns, or third-party account access. Any connected work requires a separately agreed scope and operator action.
- One-time Verify Lite work may be cancelled before the audit starts. Once review or report production has started, cancellation and any refund are handled case-by-case based on work already performed.
- Monthly managed services may be cancelled for the next billing period by notifying Clarvix before the next renewal. The operator confirms the effective date.
- Refunds are not automatic. They are reviewed by the operator against payment status, work started, and the agreed scope. No promise of a refund is made by the public scan form.
- The public scan is free; submitting it does not create a paid subscription.

## Notifications and service boundaries

- The system returns status and report URLs from the intake response and status endpoint.
- Automatic email, WhatsApp, instant-alert, self-service dashboard, and universal attribution notifications are **not** part of this launch baseline.
- Monitor and Control Tower are managed services or pilots, not an unrestricted self-serve SaaS subscription.
- Google and Meta remain outside this launch: no OAuth authorization, provider API calls, campaign activation, pixel activation, or account connection is performed by this public flow.

## Anti-abuse and recovery controls

- `Idempotency-Key` prevents accidental duplicate submissions. Reusing a key with different data is rejected with a conflict.
- Requests are limited to five per IP/email subject within a 15-minute window. The API returns `429` when the limit is exceeded.
- Public report tokens are stored hashed, expire, and are not reusable after cleanup. Logs and responses must not expose secrets or local paths.
- Scheduler work is leased to avoid concurrent execution, retries with bounded backoff, and moves to `dead_letter` after three failed attempts. An operator can recover a request with the internal `enqueue_now()` action after investigating the failure.
- Expired public requests, reports, workflow runs, review data, and related derived records are purged by the scheduler.
- CAPTCHA/Turnstile is not claimed as active in this baseline. If abuse requires it, it must be implemented and verified before being advertised.
- Rate limits are an initial control, not a guarantee against all abuse. Operators should review repeated failures, dead letters, and unusual traffic before increasing limits.

## Operator checklist

1. Confirm payment and the agreed scope before starting a paid service.
2. Do not request or store credentials in Telegram, Git, URLs, logs, or SQLite.
3. Confirm whether the work is public-only or a separately approved managed onboarding.
4. Review the report before delivery; do not treat automated findings as final without human review.
5. Record delivery, cancellation, refund, or correction decisions in the operator system.
6. Check health/readiness and scheduler status after deployment or recovery.

## Production readiness update (GB-82)

- Checkout: paid intake creates a real iCount sale through `paypage/generate_sale` using the existing Clarvix iCount API token and the AdWatch paypages (USD 43/48/52, ILS 57/62/67). Prices: Verify Lite 149 USD / 550 ILS, Monitor 129 USD / 450 ILS per month, Control Tower 349 USD / 1250 ILS per month.
- Confirmation: iCount does not HMAC-sign IPNs. Each generated sale registers an `ipn_url` containing the payment id and a per-payment random secret; only its SHA-256 hash is stored. The IPN validates that secret, amount, currency (when present), provider reference uniqueness and replay. The optional HMAC webhook remains available and fails closed without `ADTECH_ICOUNT_WEBHOOK_SECRET`. Browser return URLs never mark a payment paid.
- Recurrence: `adtech_subscriptions` stores start, current period and next renewal. Monitor and Control Tower renew monthly by a new payment link (no automatic card charging). Expired, cancelled and past_due subscriptions are not executed. Every attempt is logged in `adtech_schedule_attempts`; renewals in `adtech_subscription_events`.
- Delivery: Spacemail SMTP from contact@clarvix.net. Events are `queued`, `accepted`, `delivered`, `failed`, `bounced`, `retryable`, `dead_letter`, `skipped`. SMTP acceptance is `accepted`, never `delivered`. Until external delivery is explicitly enabled, only controlled recipients are emailed.
- Google OAuth (GA4, Search Console, GTM) stores tokens encrypted and fails closed until Google client credentials are configured. Meta is out of scope and rejected.
