# Engineering work log

## 2026-12-22 · Checkpoint 02

[Reproduction, file map, test evidence and Git handoff](ENGINEERING_CHECKPOINT_02.md). Fixed native date hydration, subscription readiness, owner queue refresh, save confirmation, profile validation and recovery. Three consecutive final browser journeys used real non-admin test sessions. The final administrative browser wrapper remains unverified; earlier failures are retained. No hosted writes.

## 2026-12-22 · Development dependency gate

Base `5f739d2` on dedicated `agents/wakati-audit-infrastructure-improvements`. Scope: fix the reproducible critical development dependency and guard the same boundary in CI. No change to request handling, authorization or schema. [Evidence and rollback](INFRASTRUCTURE_AUDIT.md) · [prior log](WORK_LOG.md).

1. Verified GitHub head, local history and Vercel deployment. Reviewed routes, roadmap, operations, migrations and fixtures. Identified the Windows advisory by comparing complete and production-only audit results.
2. Ran `npm update cross-spawn minimatch --package-lock-only --ignore-scripts --no-audit --no-fund`. Inspected all three changed dev-only lock entries. Added pre-install CI audit; no new package or custom version blacklist.
3. Node 22.22.1, npm 10.9.4, Windows. Repeated the CI audit without node_modules on old/new manifests: fail → pass. Clean `npm ci --no-audit --no-fund`, `npm ls cross-spawn minimatch`, both audits, `npm run lint`, `npm run typecheck`, `npm run build` passed on the update. Build used CI placeholders; 15/15 pages generated. CI itself not dispatched.
4. `tests/replay.ps1` passed using its own temporary PostgreSQL database with Auth stubs. A second, independent Docker Supabase project applied all eight files, showed eight ledger rows, RLS on eight public tables and queue publication. No fixtures on the pre-existing stack.
5. Ran the five existing Node test entrypoints with local CLI status on stdin. Used scratch copies changing only loopback Supabase 54321 → 56321 and Mailpit 54324 → 56324; browser and recovery got the local public settings by process environment instead of the npm wrappers' env file. Next dev on localhost:3000; Edge. Results below.

| Suite | Observed result |
|---|---|
| security | First run: tenant checks, overlap and transitions passed, owner received zero of two inserts within 5 s. Independent retry passed including Realtime and foreign isolation. Intermittence unresolved. |
| customers | Passed identity, spoof prevention, discovery, isolation, changes, quota, signal and delivery-fence checks. |
| availability | Passed recurring hours, rollback, exceptions, horizon, Chicago DST gap/fold, overlap and buffer races. |
| browser | **Failed** after registration, confirmation, owner setup, logout/login, hours, preview and sampled owner axe/overflow check. At 375px the holiday message did not appear within 30 s (browser.mjs:89). Later steps not exercised in this run. |
| recovery | Passed local customer email link, password change and login. Not an owner reset test. |

The combined second browser/security run and later Docker stop were declined. No retry of those actions. The test server was stopped; the isolated Docker project `wakati-check-5f739d2` was left running. Scratch project/config and test copies are under ignored node_modules and are not durable. Do not mistake this stack for the original. Final lint, typecheck and build rerun passed. No push, merge, release, external outreach or live writes.

List checkpoints with `git log --reverse --oneline 5f739d2..HEAD`. Review with `git diff 5f739d2..HEAD -- .github/workflows/ci.yml package-lock.json`. See [next actions](NEXT_ACTIONS.md).

## Review map · 2026-12-22

Start with [system audit](../audit/WAKATI_SYSTEM_AUDIT.md) for the decision, owner/customer review and reproducible findings. Checkpoint `59cf169` contains only the first four files below. The subsequent documentation checkpoint records evidence and future work, not additional product changes.

| Changed file | Purpose |
|---|---|
| [package-lock.json](../../package-lock.json) | Resolve patched development tooling; inspect the three dev-only entries. |
| [ci.yml](../../.github/workflows/ci.yml) | Evaluate the full locked graph before dependency installation; fail on critical findings. |
| [INFRASTRUCTURE_AUDIT.md](INFRASTRUCTURE_AUDIT.md) | Advisory trace, environment targeting, monitoring and recovery plan. |
| [ENGINEERING_WORK_LOG.md](ENGINEERING_WORK_LOG.md) | Commands, results, limits and review index. |
| [WAKATI_SYSTEM_AUDIT.md](../audit/WAKATI_SYSTEM_AUDIT.md) | Separate observations from source findings and unknown causes. |
| [README.md](../architecture/README.md) | Current architecture diagram and boundaries. |
| [DATABASE.md](../architecture/DATABASE.md) | Ordered migration effects and invariants. |
| [REQUEST_LIFECYCLE.md](../architecture/REQUEST_LIFECYCLE.md) | Trace auth, booking, queue and delivery. |
| [REPOSITORY_GUIDE.md](../architecture/REPOSITORY_GUIDE.md) | Locate implementations and related tests. |
| [LOCAL_DEVELOPMENT.md](../architecture/LOCAL_DEVELOPMENT.md) | Reproduce checks without sharing databases. |
| [MINNESOTA_MARKET_RESEARCH.md](../market/MINNESOTA_MARKET_RESEARCH.md) | Local data, segment hypotheses and privacy boundaries. |
| [MINNESOTA_COMPETITOR_ANALYSIS.md](../market/MINNESOTA_COMPETITOR_ANALYSIS.md) | Official plan snapshots and differentiation risks. |
| [MINNESOTA_GO_TO_MARKET.md](../market/MINNESOTA_GO_TO_MARKET.md) | Interview prompts, consenting cohort and metric definitions. |
| [MINNESOTA_LAUNCH_ROADMAP.md](MINNESOTA_LAUNCH_ROADMAP.md) | Sequence validation and pilot decisions. |
| [RELEASE_READINESS.md](RELEASE_READINESS.md) | Explicit no-go gates and evidence required. |
| [NEXT_ACTIONS.md](NEXT_ACTIONS.md) | Resume commands, scratch-stack state and first manual reproduction. |
