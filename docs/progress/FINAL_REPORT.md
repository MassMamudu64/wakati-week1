# FINAL REPORT

# Local MVP assessment — not production ready

**Scope.** Owner-only, one business per owner, one simultaneous appointment per business. Opening hours opt active services into public booking. Owner-only cancellation and rescheduling before arrival. Appointment-based queue, not walk-ins. Private receipt holders can check in and read their own status; owner dashboard uses Realtime and customers refresh every 15 seconds. Estimates use full scheduled durations ahead, not elapsed service time.

**Evidence.** npm run lint, typecheck, build, test:security and test:browser passed locally. The security suite uses real password sessions and synthetic records; one of two overlapping requests succeeded. Duplicate check-ins produced one ticket. Only the owner received both subscribed inserts. Edge tested registration through completion, 375px booking and offline recovery. Axe checked owner appointments, customer form and receipt for serious/critical issues and horizontal overflow. Not a full WCAG audit. Mailpit accepted local email; the test advanced the appointment clock via fixture update. No real SMTP delivery asserted.

**Migration review.** Restored missing December 3 grants from local ledger. All five migrations passed disposable PostgreSQL replay with stub Auth schema and deliberately broad initial grants. Verified mail claim lease. Live local catalog: eight tables with RLS, no anonymous direct reads or authenticated TRUNCATE, private worker claim. Local missing-slug catalog query took 2.208 ms once; not a load test. Production npm audit: zero known vulnerabilities after PostCSS override. Tracked environment inventory showed only the example; limited credential-pattern scan found no match, not a history audit.

## Release blockers, highest priority first

1. **P0:** Reconcile migration history and verify clean full Supabase staging provisioning, isolation, concurrent booking and restore before any production migration.
2. **P0:** Protect bearer receipt URLs from logging and leakage; enforce public RPC abuse limits, notification quotas and recipient safeguards. Production SMTP, worker retry and monitoring remain unverified.
3. **P1:** Exercise DST boundaries, sustained contention, stale owner edits, repeated offline cycles and broader browser/keyboard/screen-reader coverage. Owner rescheduling currently uses UTC.
4. **P1:** Validate operational alerts, dependency updates, credential rotation and backup recovery in the target environment.

[Runbook](../OPERATIONS.md) · [Evidence log](WORK_LOG.md) · [Feature inventory](MASTER_ROADMAP.md)

Update 2026-12-16: [Customer application results](CUSTOMER_APP_REPORT.md) supersede the earlier owner-only scope and migration count.

Availability update: verified scheduling, Chicago DST and concurrent break enforcement locally. See [availability](../AVAILABILITY.md). Production gates remain open.
