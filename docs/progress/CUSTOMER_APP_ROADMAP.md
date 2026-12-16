# Customer experience — 16 December

Baseline: guest reservation, active catalog by slug, weekly slots, exclusion constraint, receipt status and check-in, owner FIFO Realtime, booking outbox and owner-only auth screens. Missing: discovery, customer identity and history, self-service, review, customer Realtime and queue email.

Plan: protect identity and ownership in PostgreSQL first; reuse Auth and booking routes; add discovery, review and account management; connect live tickets and outbox; verify two customers plus guest and owner journeys on local Supabase.

## Local acceptance
- VERIFIED — Existing owner paths plus customer signup, email confirmation, password login, recovery, profile, logout and immutable registration type.
- VERIFIED — Searchable public directory, service choice, date, available times, review, guest and authenticated reservation, overlapping request rejection.
- VERIFIED — Personal agenda, history, private details, rescheduling, cancellation, arrival, position, live transitions and completion.
- VERIFIED — Queue events in the outbox, single handoff under concurrent attempts and no automatic resend after uncertain delivery.
- IMPLEMENTED — UNVERIFIED — Production SMTP handoff and cloud Realtime. No external environment changed.
- BLOCKED — Release pending the [customer report](CUSTOMER_APP_REPORT.md) checks.
