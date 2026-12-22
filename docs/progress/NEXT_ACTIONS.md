# NEXT ACTIONS

## Checkpoint 02 takes precedence

Read [Checkpoint 02](ENGINEERING_CHECKPOINT_02.md) for the verified changes and local Git handoff. Do not rerun Checkpoint 01's original fixture commands against a populated database. On a disposable default-port stack, run all five unmodified npm suites, especially the browser test with its scoped Mailpit delivery and cleanup. Verify a fresh build, multiple queue transitions, an offline owner and cold navigation. No hosted write or deployment authorized.

## Resume here · 2026-12-22

1. In the dedicated worktree run `git status -sb`, `git log --reverse --oneline 5f739d2..HEAD` and `git diff 5f739d2..HEAD -- .github/workflows/ci.yml package-lock.json`. First checkpoint: `59cf169`. Read the [work log](ENGINEERING_WORK_LOG.md) and [audit](../audit/WAKATI_SYSTEM_AUDIT.md).
2. The scratch Docker project `wakati-check-5f739d2` was left running after stop was declined. It is separate from `wakati-week1`. Only if later authorized, stop that specific scratch project with `npx supabase stop --project-id wakati-check-5f739d2` (no volume deletion). Do not target the original. Scratch copies under node_modules are removed by npm ci.
3. For a subsequent authorized test run use the [isolated setup and commands](../architecture/LOCAL_DEVELOPMENT.md). Don't run npm integration wrappers in the original populated environment. Reproduce browser.mjs:89 first: save tomorrow's UTC weekday, add a closure seven days later, save a 21-day window, preview, then select the closed date on a 375px guest page. Check sanitized calendar response, date control, change event, status and disabled Find times. Compare cold versus warm loads. Do not log receipts, cookies, email or link queries.
4. Retest owner Realtime on cold/warm starts. Verify two owner events, zero foreign events and polling/reconnect. Then address role resolution and recovery failures in a separate focused change with owner/customer/expired-session cases. See [release decision](RELEASE_READINESS.md).
5. No hosted writes, outreach, push or deployment. Follow the [Minnesota roadmap](MINNESOTA_LAUNCH_ROADMAP.md) only within available authorization.

## Historical notes (older file counts superseded; eight repository migrations)

1. Preserve local data. Compare the local migration ledger (November 23 and December 3) with the five repository files. December 15 SQL is already in this database via psql; do not reapply. Rehearse clean Supabase provisioning separately before reconciling ledger entries.
2. Exercise the private mail worker against a controlled SMTP sink with failure, lease expiry and retry cases. Test sender restrictions, rate limits and receipt-path redaction before enabling public traffic.
3. Run the two-tenant suite and browser journey in an isolated staging equivalent; test DST gaps/folds, stale edits and high contention. Review backups and restore. See [operations](../OPERATIONS.md).
4. No deployment, push, cloud changes or real emails authorized.

Customer update: seven migrations total. Both December 16 migrations are also already applied locally. Start with the [customer release checklist](CUSTOMER_APP_REPORT.md#release-blockers-and-recovery).

Availability update: eight total migrations. All three December 16 files are already applied locally via psql. Reconcile history before future CLI application.
