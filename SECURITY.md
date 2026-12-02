# Security and release checks

This application runs as a Cloudflare Worker with D1 and R2. The current Sites publication is owner-private. A public launch requires separate configuration of administrator authentication and edge abuse controls.

The current Sites runtime has a generated 256-bit `PRAYER_RATE_SALT`, stored as a secret. It is applied with the next deployment. Configure a new secret when moving to another hosting environment.

## Application safeguards

- Production requests need a trusted Sites identity or, when `AUTH_MODE=cloudflare`, a verified Access JWT with the configured issuer, audience, required claims and RS256 signature. Only active administrators receive permissions. Never expose the Worker behind a gateway that forwards arbitrary client-supplied identity headers.
- The local owner shortcut requires both a non-production build and explicit `AUTH_MODE=preview`. Production builds do not automatically sign in a local owner.
- Owners manage administrators. Pastors and designated prayer workers can read prayer requests; content editors cannot. All administrative reads/writes and API errors use `private, no-store`.
- All writes require the exact same Origin and reject `Sec-Fetch-Site: cross-site`. Administrative JSON bodies are limited to 64 KiB, prayer forms to 32 KiB and upload requests to 5 MiB plus 64 KiB multipart overhead. Actual streamed bytes are counted before parsing, even without Content-Length.
- Each response gets CSP with a fresh script nonce, no inline-script/eval exemption, no external framing, restricted browser permissions, nosniff and HSTS. Inline styles remain allowed for the framework and admin UI. HTTPS images are supported for administrator-selected cover images.
- Images require an active content administrator, a supported raster MIME type, a matching file signature and a maximum 5 MiB file size. Signature checks are not a full image decoder or malware scanner. SVG/HTML uploads are not supported. Public media routes only serve the generated event image keys.
- Public content is HTML-escaped. SQL queries use bound values. Public page reads filter expired events without database writes; trusted administrative reads archive expired events.
- D1 rate reservations use one atomic conditional insert, so concurrent requests share the same limit. Scope and identity are hashed before storage. Prayer attempts: 20/hour/IP, accepted prayers: 5/hour/IP; admin reads: 120/min/user; admin writes: 30/min/user; image library: 60/min/user; uploads: 20/hour/user. Rate limiting is abuse resistance, not a substitute for edge DDoS protection. NAT/shared IPs share prayer limits.
- Turnstile, when configured, requires server validation with the matching hostname and `prayer` action. Outbound validation and email requests have timeouts. Unexpected API errors do not expose internal exception details.

## Required before public launch

1. Configure the final domain and restricted admin authentication for both `/admin*` and `/api/admin*`; configure the desired 30-day Access session in the identity provider. Test missing, invalid, expired and revoked identities against the deployed gateway. This is external configuration, not an application-owned session.
2. Configure `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and a high-entropy secret `PRAYER_RATE_SALT`. Until both Turnstile keys are configured, CAPTCHA is disabled; bounded forms, honeypot and D1 rate limits remain active. Before using Cloudflare mode, set `CF_ACCESS_TEAM_DOMAIN` and `CF_ACCESS_AUD` and test verified JWTs.
3. Configure email delivery (`RESEND_API_KEY`, `PRAYER_FROM_EMAIL`, `PRAYER_TO_EMAIL`) and verify delivery. Missing email credentials currently mean prayers are stored without an email notification.
4. Enable provider edge rate limits/WAF as available, monitor traffic/cost limits and complete data backup/restore and retention decisions for prayer requests and uploaded media.
5. Repeat dependency auditing, application tests, real-browser CSP checks and authenticated/anonymous deployed checks. A clean dependency audit is not proof that every vulnerability is absent.

## Verification

- `npm run test:security`: isolated guard, upload, header and SQL reservation tests.
- `npm run build`, then `npm run test:security:integration`: runs the production Worker on loopback port 8788 against a fresh temporary D1/R2 state, with email/CAPTCHA secrets explicitly empty. It simulates the Sites gateway identity headers locally for role tests. It does not test gateway header stripping, Access JWT delivery or remote DDoS protection. Temporary test data stays under the reported OS temporary directory.
- `npm audit --omit=dev` and `npm audit` report known package advisories. Review applicability and test after updating; avoid blind force upgrades.

Keep credentials and private prayer data out of commits and logs. Report suspected unauthorized access to the church website owner.
