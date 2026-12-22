# Infrastructure audit · 2026-12-22

**Decision: hold release.** Repository and hosted inspection were read-only outside the dedicated worktree and isolated test resources. No live configuration, migration, account, notification or deployment change.

## What is running

- GitHub `wakati/mvp`, the local branch point and the latest READY Vercel Production build all resolve to `5f739d2e4d7eaf9150943f3229c578094c384fe6`. GitHub open-issue search returned no results. The original checkout has unrelated local edits and SQL snippets; none were imported. No repository AGENTS file found.
- Vercel `wakati-mvp`: Next.js 15.5.29, Node 22.x, SSO protection reported for all deployments; password protection off. An authorized GET of the [customer login](https://wakati-mvp.vercel.app/login?customer=1) returned 200 and the customer sign-in heading. This is not an anonymous access test or a login test.
- The three public app variables (Supabase URL, anon key and site URL) were listed for **Production only**. The configured public API URL matched the original checkout's linked **Book-Wakati** project reference. No key values needed. This verifies configuration, not the database ledger, callback settings or a successful hosted transaction.
- Recent Production logs (55-minute lookback) included missing Supabase URL/key errors on an **other deployment**, at middleware/function level. The latest deployment's filtered error/fatal count table was empty. Don't attribute the registration complaint to those events. Check stale deployment traffic and configuration before changing anything. No raw URLs with user tokens or request bodies retained here.
- Build events showed one critical and one low finding, deprecated ESLint 9.39.5 and webpack cache serialization warnings (116/272 KiB). The latter are cache diagnostics, not measured user latency. Plan a separate ESLint compatibility review; no framework jump in this fix.

## Dependency incident and correction

The same baseline manifests in a new directory with a writable npm cache and no installed modules reproduced Vercel's **1 critical + 1 low**. An initial full-tree report also counted affected parent packages (13 critical, 2 low); these were not 15 independent flaws. The runtime-only audit found none. Vercel logged counts, not advisory IDs; attribution comes from auditing that exact lock.

| Development path | Evidence | Local correction |
|---|---|---|
| ESLint 9.39.5 → cross-spawn 7.0.6 | Windows batch command injection [critical](https://github.com/advisories/GHSA-ghv9-86vm-4v8m); related [argument handling](https://github.com/advisories/GHSA-m6qr-m48x-3xhh) and [command handling](https://github.com/advisories/GHSA-w3gc-668g-rf8f) | 7.1.2 within ^7.0.6; same declared dependencies and Node floor |
| TypeScript ESLint parser → typescript-estree → minimatch 11.0.9 | [Low: shared matcher cache weighting](https://github.com/advisories/GHSA-3924-r96c-gp9w) | 11.0.21 within ^11.0.1; required nonrecursive-glob-match advanced 1.1.0 → 1.1.9 |

The Windows development environment makes the first advisory relevant. ESLint uses the helper for CLI subprocesses. This is not evidence of remote application compromise or of untrusted input reaching that path. No new dependencies, overrides, runtime versions or migration edits. The [lockfile](../../package-lock.json) fixes resolution; the [CI workflow](../../.github/workflows/ci.yml) checks the lock **before install** on existing PR and main-push triggers. A critical finding or failed registry check stops this job; lower severities remain visible. This adds registry availability as a dependency, not a replacement for reviewing advisories. No automated fix or forced upgrades.

Reproduce in separate clean directories containing the two manifests from each revision:

```sh
npm audit --include=dev --audit-level=critical
npm audit --omit=dev
```

First command exited 1 at baseline and 0 with the new lock; full and production audits now report zero. Results are registry snapshots, not permanent guarantees. See the [run log](ENGINEERING_WORK_LOG.md).

## Environment boundaries and operations

| Boundary | Current evidence | Next control |
|---|---|---|
| Local | Original Docker ledger has only 202611230001 and 202612030001; **not** a disposable database. Fresh separate stack recorded all eight. | Retain original data. Compare actual objects and hashes against all eight files before any ledger reconciliation. Never apply the six again based only on missing rows. |
| Hosted test | No separate staging project verified. Production labels aren't a test sandbox: callbacks, mail, writes and retention may affect real users. | Provision a dedicated protected preview/staging target and separate Supabase project with explicit preview variables, exact callbacks, synthetic data and SMTP sink. Verify the target ref before any tests; never fall back to Production. |
| Production | Book-Wakati configured; eight hosted versions reported but not independently read. | Authorized operator compares version ledger, grants, RLS, triggers, indexes, Realtime and Auth allowlists against [database inventory](../architecture/DATABASE.md). Keep protection on. |

**Monitoring plan, not installed:** record operation, outcome code, latency bucket, environment and random correlation ID. Never record contact fields, auth parameters, receipt paths, tokens or bodies. Separate legitimate slot conflicts from system failures. Alert on failed synthetic bookings, unexpected 5xx, stale queue refreshes or growing mail age; monitor attempts ≥5, stuck dispatches and worker exits. Assign an on-call owner and test alert routing in staging. No scheduler or external delivery verified. Reconcile uncertain sends by Message-ID; don't clear a handoff marker blindly.

**Restore/rollback drill, not performed:** establish backup retention, recovery point/time objectives and responsible operator. Restore an approved snapshot into isolated access-controlled infrastructure with outbound mail disabled. Validate schema/ledger, counts, constraints, auth mapping, RLS, subscriptions and outbox without exporting personal records. Record elapsed time and data gap. On release failure, pause sends and affected writes, preserve new reservations, restore the previously compatible application and worker together only after approval; verify synthetic smoke checks and reconcile outbox before reopening. Prefer forward schema repair, never reset or blindly overwrite live data. See [operations](../OPERATIONS.md).
