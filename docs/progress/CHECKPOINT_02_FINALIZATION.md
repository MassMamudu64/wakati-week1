# Checkpoint 02 finalization — 2026-12-22

**Ready for local review and a bounded design increment. Not approved for public release.**
This supersedes the split Git handoff and pending administrative browser rerun in the [original record](ENGINEERING_CHECKPOINT_02.md). The [design handoff](../design/DESIGN_HANDOFF.md) proposes no runtime change.

## Source of truth

- Local branch: `agents/wakati-audit-infrastructure-improvements` in `C:/Dev/wakati-week1.worktrees/wakati-audit-infrastructure-improvements`.
- Verified tip: `5ba62a206d1f497c6b6edc588b7facef6b31bcff`; tree `c29f54c0491ac6b9c2ee9589cc823032db241edc`. The finalization commit adds only these two documents after that tip.
- Main checkout `C:/Dev/wakati-week1` stayed on `wakati/mvp` at 5f739d2. Existing environment example, generated types and eight untracked SQL snippets there were untouched.
- Recovery source: worktree's `WAKATI_CHECKPOINT_02.bundle`, verified against prerequisite f3b1fbd and the clean isolated clone at `C:/Users/massk/AppData/Local/Temp/vscode-agent-codex-sandbox-V0jpcG/wakati-cp02-local`. The temporary clone is not needed for review.

The worktree started at cf69cb4 with an empty staged diff and 15 checkpoint paths already edited. Imported bundle objects without checkout. Verified ancestry, then matched all 26 normalized file blobs in both locations against the tip. Staged only the matching 15 paths and verified the entire index tree before advancing HEAD with an expected-old-value Git update. All four recovered commits retain their original parents and IDs. No merge, reset, rebase or file overwrite. The generated development-path change in `next-env.d.ts` and untracked bundle are intentionally outside the commit. No remaining implementation differences.

Linear history from root through Checkpoint 01: 4b9e01d → 2f43cbb → a2fa840 → 316a222 → 5540a17 → 33cc967 → 56d9ab3 → a41a5ea → 9f580c6 → 7c0f804 → 5f739d2 → 59cf169 → f3b1fbd.

```text
27a7cda Preserve mobile holiday selections made before booking hydration
d3f673d Wait for owner queue replication before refreshing and testing arrivals
cf69cb4 Validate account roles and surface recovery and sign-out failures
f71c2b2 Confirm owner service and availability saves after committed writes
5059443 Refresh the authorized owner queue independently of route transitions
f334b5e Verify owner reconnection after an arrival while offline
5ba62a2 Record Checkpoint 02 evidence, limitations and local handoff
```

### Review inventory

26 files, +544 / −113. Diff whitespace check passed. A = added, M = modified.

```text
M	docs/architecture/REQUEST_LIFECYCLE.md
A	docs/progress/ENGINEERING_CHECKPOINT_02.md
M	docs/progress/ENGINEERING_WORK_LOG.md
M	docs/progress/NEXT_ACTIONS.md
M	docs/progress/RELEASE_READINESS.md
M	src/app/account/page.tsx
M	src/app/actions.ts
M	src/app/auth/confirm/route.ts
M	src/app/book/[slug]/form.tsx
M	src/app/book/[slug]/page.tsx
M	src/app/dashboard/availability/editor.tsx
M	src/app/dashboard/availability/page.tsx
M	src/app/dashboard/queue/page.tsx
A	src/app/dashboard/queue/rows.ts
A	src/app/dashboard/queue/tickets.tsx
A	src/app/dashboard/save-form.tsx
M	src/app/dashboard/services/page.tsx
M	src/app/layout.tsx
M	src/app/live.tsx
M	src/app/recover/page.tsx
A	src/app/session/page.tsx
M	src/lib/auth.ts
M	tests/browser.mjs
A	tests/holiday.mjs
M	tests/recovery.mjs
M	tests/security.mjs
```

```sh
git log --reverse --format="%H %P %s" 5ba62a2
git diff --check f3b1fbd..5ba62a2
git diff f3b1fbd..5ba62a2
git diff --stat 5ba62a2..HEAD
```

## Isolated verification

Windows, Node 22.22.1, npm 10.9.4, Next 15.5.29, Supabase CLI 3.4.0, Edge 159.0.4402.78. Used a fresh archive of the tip, a new Docker project and synthetic identities. Default ports were occupied. Only in the scratch copy: project ID and replay container suffix to `wakati-final02-5ba62a2`, 5432x to 5732x (API 57321, Mailpit 57324), inspector 8083 to 8184, localhost app and auth callbacks 3000 to 3102. Compared 57 inputs after reversing these substitutions. No assertion, timeout, application source or migration changes. Background launch was unavailable; foreground production server worked.

| Check | Result | Evidence |
|---|---|---|
| npm ci --no-audit --no-fund | Pass | 330 packages |
| npm audit --include=dev --audit-level=critical; npm audit --omit=dev | Both pass | Zero vulnerabilities reported in both scopes |
| Supabase start; ./tests/replay.ps1 | Pass | Eight migrations on fresh DB; disposable replay, grants, booking and mail lease checks |
| npm run typecheck; npm run lint; npm run build | All pass | 16/16 pages generated |
| npm run test:security | 3/3 pass | Tenant boundaries, queue events, booking races, outbox claim and ambiguous delivery handling |
| npm run test:customers | 1/1 pass | Account isolation and visit authorization |
| npm run test:availability | 1/1 pass | Exceptions, conflicts, rollback and Chicago DST gap/fold |
| npm run test:browser | 3/3 consecutive passes | Administrative wrapper, cold through warm; details below |
| npm run test:recovery | 1/1 pass | Both roles, invalid session, opposite login form, missing profile denies owner navigation, sign-out |

The full browser runs covered owner/customer authentication, service creation/edit and availability save, 31-start preview, ordinary and pre-hydration mobile closure explanations with disabled search, guest/account booking, early check-in rejection, rescheduling, cancellation, history, Mailpit acceptance, private outbox checks, queue updates and offline/reconnect for both views. Sampled overflow and serious/critical axe checks passed. No intermittent failure observed in these runs; three passes do not prove lossless delivery. Nonblocking notices: ESLint deprecation, CLI update and webpack cache size. No required local suite remains blocked. Final counts for users, businesses, appointments, queue and notifications were zero; stopped only the new stack with backup enabled.

**Repeat:** use a fresh archive and disposable Docker project, not the linked hosted project. Apply the scratch substitutions above to Supabase config, test endpoints and replay container. Install with the command above, then run `npx --no-install supabase start -x studio,edge-runtime,analytics,vector,storage-api,imgproxy,postgres-meta`. Follow [local setup](../architecture/LOCAL_DEVELOPMENT.md) for local public values only. Confirm loopback targets before running fixtures. Run replay, audits and compile checks, then keep `npm run start -- -p 3102 -H localhost` in another terminal. Run the npm suites in table order with the indicated repetitions. The wrappers pipe local CLI status directly to the tests; never log it or copy administrative credentials into browser variables.

## Security and release decision

Local inspection found RLS enabled on all eight public tables, no anonymous table SELECT or authenticated TRUNCATE, and queue publication enabled. Among tested API roles only service role could call claim_notification, enqueue_arrival and queue_snapshot. Anonymous callers could not advance queues, change bookings, save availability or list private visits. Public slots, reserve, wait_status and check_in remain scoped entry points. These are local findings, not a hosted permissions attestation.

Read [request lifecycle](../architecture/REQUEST_LIFECYCLE.md) alongside the diff. Owner access depends on validated roles and tenant authorization, not visible links. Recovery and logout failures are surfaced. Save confirmations follow committed writes. Owner queue reads use the authenticated session and RLS; replication readiness precedes event tests, subscription/online refresh and 15-second polling cover missed updates, stale responses are discarded and listeners cleaned up. Customer invalidations trigger authorized server reads. Some failed booking/receipt reads can still resemble empty results.

Read-only checks found GitHub MVP and latest ready Vercel Production at 5f739d2, not the checkpoint. Node 22, SSO protection and production-only public settings pointing to Book-Wakati were observed. No error/fatal entries in the sampled 30-minute window is not monitoring evidence. No push or deployment.

**Before public release:** establish protected staging separate from production; compare hosted migration ledger and effective grants; repeat both journeys with real staging callbacks, expiry, revocation and extended disconnects. Verify restore and rollback drills, scheduled notification execution, sender, retry/bounce behavior and actual delivery (Mailpit is local only). Validate redacted alerts and rate controls, manual assistive technology, privacy, consent and retention decisions. See [release gates](RELEASE_READINESS.md). Do not use Production as staging.
