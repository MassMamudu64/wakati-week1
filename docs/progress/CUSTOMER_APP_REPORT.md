# Wakati customer app — December 16, 2026

**Local customer journey: VERIFIED. Production release: BLOCKED.** This supersedes the original owner-only assessment for customer features.

## What changed

- The landing page searches active services and businesses with published hours. Only a public slug, title and up to four active service names are projected. Existing booking pages now include service cards, date and time choices, editable review and confirmation.
- Customer signup uses existing Supabase Auth, verification, login, logout and a password recovery link. Existing profiles retain owner behavior. Customer intent is stored once on profile creation, not derived from mutable user metadata on subsequent requests. Customers cannot create businesses, upgrade their role or use owner pages.
- Signed-in customer reservations use the verified account ID and email, not submitted identity. The account dashboard includes live tickets, next and upcoming appointments, history and profile editing. Customers can reschedule to available times or cancel before start and before check-in. Account receipts require their original identity. Guest receipts remain random bearer capabilities for status and arrival only; guests contact the business for changes. No guest history is inferred from email.
- Customer queue updates use opaque, per-visit Supabase Realtime refresh signals without customer data. The server rereads authorized status on signal, reconnect and a 15-second fallback. Ticket position, waiting count and estimated duration are shown; serving is the existing call-next state.
- Existing notification outbox handles booking and queue events. A conditional dispatch marker fences concurrent senders. Explicit SMTP rejection allows retry; uncertain handoffs require reconciliation instead of automatic resend. No worker was scheduled.
- Database limits: six reservations per normalized address in ten minutes and forty per business per minute. The database rechecks availability and excludes overlapping intervals. Two additive migrations were replayed and applied only to local Docker. No existing appointments reassigned.

## Actual checks

| Check | Outcome |
|---|---|
| npx tsc --noEmit, npm run lint, npm run build | PASS, 14 pages generated |
| npm run test:security | PASS: two tenant sessions, owner isolation, overlap race, FIFO controls and restricted Realtime |
| npm run test:customers | PASS: customer role, discovery, spoofed contact replacement, foreign receipt denial, guest isolation, overlapping reschedule, cancellation, check-in, three Realtime updates, queue event deduplication, concurrent and ambiguous handoff suppression, quota |
| npm run test:browser | PASS: Edge owner registration through service and hours, guest review, Mailpit acceptance, early arrival rejection, offline/refresh recovery, customer registration and profile, mobile search and empty state, booking, reschedule, cancel, second visit through completion and history |
| npm run test:recovery | PASS: Mailpit recovery link, password replacement and login |
| tests/replay.ps1 | PASS: seven migrations on disposable PostgreSQL with Auth stub, grants, booking and mail lease |
| Visual and accessibility | Desktop and 375px landing inspection; corrected wrapping search button. Edge suite checks overflow and serious/critical axe findings on sampled views. Not a full accessibility audit. |

The browser fixture moves only its own synthetic reservations into non-overlapping arrival windows. Mailpit HTTP acceptance and local worker tests are not proof of provider delivery.

## Release blockers and recovery

1. Reconcile migration history before CLI application: the December 15 and 16 migrations are already present locally via psql. Do not replay against the current populated database. Verify a fresh full Supabase staging project, backup restore, Realtime and access policies.
2. Configure exact recovery URLs, SMTP sender and private worker; validate real provider behavior, retries and reconciliation. Keep receipt paths and authentication parameters out of logs. Apply upstream abuse controls: database quotas alone do not protect against distributed traffic.
3. Exercise additional devices, assistive technology, daylight-saving boundaries, peak contention and adverse network conditions. Review guest link expiry/rotation and account retention policy before public rollout.

See [operations](../OPERATIONS.md) for commands and [roadmap](CUSTOMER_APP_ROADMAP.md) for the starting inventory.
