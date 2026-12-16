# NEXT ACTIONS

1. Preserve local data. Compare the local migration ledger (November 23 and December 3) with the five repository files. December 15 SQL is already in this database via psql; do not reapply. Rehearse clean Supabase provisioning separately before reconciling ledger entries.
2. Exercise the private mail worker against a controlled SMTP sink with failure, lease expiry and retry cases. Test sender restrictions, rate limits and receipt-path redaction before enabling public traffic.
3. Run the two-tenant suite and browser journey in an isolated staging equivalent; test DST gaps/folds, stale edits and high contention. Review backups and restore. See [operations](../OPERATIONS.md).
4. No deployment, push, cloud changes or real emails authorized.

Customer update: seven migrations total. Both December 16 migrations are also already applied locally. Start with the [customer release checklist](CUSTOMER_APP_REPORT.md#release-blockers-and-recovery).

Availability update: eight total migrations. All three December 16 files are already applied locally via psql. Reconcile history before future CLI application.
