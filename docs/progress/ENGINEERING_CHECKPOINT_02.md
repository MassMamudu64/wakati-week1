# Wakati · Engineering checkpoint 02

**2026-12-22 · Local fixes verified with a qualification. Completion gate still open.** Six production-build Edge journeys in two groups of three passed on the isolated Supabase project using ordinary test accounts. The exact admin-backed browser runner was not green on the final tree: Docker access became unavailable before it could be repeated with the final fixes. Do not infer hosted readiness. No push, deploy, remote configuration, hosted user, SQL, grants, migration or dependency change.

Start from **f3b1fbd** on `agents/wakati-audit-infrastructure-improvements`, following **59cf169**. Both retained. This supersedes the local P1-01, P1-02, P2-01, P2-02 and P2-04 observations in the [original audit](../audit/WAKATI_SYSTEM_AUDIT.md), not the release decision.

## Reproduction and code-reading paths

### 1. Missing closure on a cold mobile load · 27a7cda

Read [browser journey](../../tests/browser.mjs) → [early picker regression](../../tests/holiday.mjs) → [form](../../src/app/book/%5Bslug%5D/form.tsx) → [calendar rules](../../src/lib/calendar.ts) → [availability RPCs](../../supabase/migrations/202612160003_availability.sql).

- Publish 09:00–17:00 for tomorrow's UTC weekday, close that weekday seven days later and set a 21-day horizon. Preview 31 half-hour starts. At 375×812 open the booking link, withhold scripts, fill the holiday on the native picker, release scripts. The baseline showed the selected date but no explanation and an enabled Find times button. Reselecting after hydration worked. The original failure was not captured with a trace; this reproduces the symptom, not every possible cause of a missing holiday.
- Save passes the closed dates into the transactional weekly schedule. The calendar projection calculates local today/horizon in the business timezone and includes in-window dates. SQL rejects closures independently of UI. A native change before React attached its handler left controlled state at the initial day. The form now reads the field once at mount; later edits still use onChange. No conversion of the business date to a browser-local instant.
- The regression checks persisted calendar output, blocks scripts deterministically, and asserts retained input, live explanation and disabled submission. The original normal holiday, closed weekday and open-day assertions remain. In the controlled Chicago-calendar case the old selection failed before hydration and passed afterwards; the corrected version passed 9 delayed + 9 ordinary selections across Chicago, Los Angeles and Kiritimati. A test implementation initially released a Playwright route twice; the final helper removes the handler after the assertion.

### 2. Owner event readiness and stale queue · d3f673d, 5059443

Read [security test](../../tests/security.mjs) → [Live](../../src/app/live.tsx) → [queue page](../../src/app/dashboard/queue/page.tsx) → [shared read](../../src/app/dashboard/queue/rows.ts) → [tickets](../../src/app/dashboard/queue/tickets.tsx).

- Connect independent owner and outsider sessions, immediately issue duplicate check-in then a second arrival. A joined channel alone need not mean the Postgres stream is ready. Both the test and owner listener now request `postgres_changes_options.wait`; only then does the test publish. Subscription failures surface immediately. The original ordered pair, empty foreign stream and five-second event window remain unchanged. Three consecutive real runs passed. The cold miss in Checkpoint 01 cannot be attributed retrospectively with certainty.
- The browser gets its own session token before joining. The Supabase client keeps its token callback for subsequent refreshes. A disposed listener cannot subscribe after delayed auth; cleanup removes channels, timer and online handler. Reconnect/subscription triggers an immediate reread. Customer opaque broadcasts and 15-second fallback remain.
- An open owner tab timed out waiting for Call next once. On a later run a socket event and fresh queue response arrived but action visibility lagged about 21 seconds. The first owner render still requires the server business guard. Subsequent signals reread only that business's waiting/serving rows through the same SELECT and RLS with the caller's browser client. They do not rely on a full App Router transition or trust event contents. A request sequence drops late reads; an error is distinct from empty and offers retry. Mutations still use requireBusiness and advance_queue. No service key in application code.
- Browser coverage opens an empty queue **before** guest arrival, requires Call next and Complete within ten seconds each and checks offline customer recovery, completion and history. Commit f334b5e adds a second arrival while the owner is offline, then requires the ticket within ten seconds of reconnect. The query intentionally selects customer display name only for the authorized owner, not contact email.

### 3. Role handling and recovery · cf69cb4

Read [profile resolver](../../src/lib/auth.ts) → [actions](../../src/app/actions.ts) → [callback](../../src/app/auth/confirm/route.ts) → [recovery](../../src/app/recover/page.tsx) → [regression](../../tests/recovery.mjs).

- The previous recovery action always returned to customer login. Several entry points also interpreted a missing profile as a false customer flag. Sign in from the opposite form and remove only a throwaway customer's profile to exercise the failure branch. The profile query filters by verified user ID and validates a boolean and nullable display name using Zod. Only explicit false denotes an owner. [Header](../../src/app/layout.tsx), [account](../../src/app/account/page.tsx), owner guards, confirmation and [booking](../../src/app/book/%5Bslug%5D/page.tsx) use this boundary. A signed-in user with unreadable profile cannot silently become an owner or book as a guest. [Account help](../../src/app/session/page.tsx) allows retry/sign-out without admin links.
- Sign-out checks the returned error and verifies local session removal. Recovery checks request errors without announcing a missing account, validates the session and profile before updating, distinguishes failed sign-out after a changed password and uses the stored role to select login. Request and logout failures previously reported success. Public errors never contain upstream details.
- Owner and customer Mailpit resets, unauthenticated reset refusal, opposite-form login, missing-profile denial on account/dashboard/onboarding, logout, protected-route denial and login back into account help passed. Separate local fault injection returned one HTTP 500 for logout and 429 for reset: the error views appeared, retry closed the session and no false sent notice appeared. Faults were test-process-only, not production switches.

### 4. Additional confirmed owner-save regression · f71c2b2

Read [service actions](../../src/app/actions.ts) → [save form](../../src/app/dashboard/save-form.tsx) → [services](../../src/app/dashboard/services/page.tsx) and [availability](../../src/app/dashboard/availability/page.tsx) → [editor](../../src/app/dashboard/availability/editor.tsx).

Two production-build runs timed out on Active. A diagnostic availability save returned 303 and persisted one holiday, 21 days and one interval without rendering confirmation. In six repeated service creations, six writes succeeded but only two screens confirmed within four seconds. Using dashboard links alone still failed three times (two service, one availability); removing revalidation also failed and was reverted. Inline action state alone still stalled: a five-submit probe received success in all five 200 responses but left Saving visible twice. These were client transition failures, not failed writes. An [upstream discussion](https://github.com/vercel/next.js/issues/97990) describes similar symptoms; a particular framework defect is **not** proven.

The shared form keeps a server action for pre-hydration use. Hydrated submissions await that same authorized action, disable the pending button and replace the current document with a fixed local confirmation URL on explicit success. This costs a full page load but never retries a mutation because the previous UI was stale. Errors stay visible. Revalidation, scoped updates, duration checks, transactional hours and existing booking routes remain. A repeat of the six-submit probe confirmed all six writes and the expected visible row count each time. Browser tests now verify one created service, persisted edits and saved horizon through the actual dashboard links.

## Verification ledger

Windows, Node 22.22.1, npm 10.9.4, Next 15.5.29, headless Edge. No hosted testing. Original local database was not a fixture target.

| Check | Actual outcome |
|---|---|
| npm audit --include=dev --audit-level=critical; npm audit --omit=dev | Both zero known findings on final run. |
| npm run typecheck; npm run lint; npm run build | Passed. Production build generated 16/16 pages. |
| security | 3/3 passed with real sessions, ordered owner events, foreign denial, duplicate check-in, FIFO, booking race and authorization. |
| customers | Passed identity, isolation, overlap, cancellation, quota, customer Realtime and delivery fencing. |
| availability | Passed rollback, horizons, holidays, Chicago DST gap/fold, overlap and buffer races. |
| recovery | Passed both roles and missing profile with real Auth/Mailpit. Later changes were confined to owner saves and queue display. |
| browser, administrative harness | Initial failures above. One instrumented journey including Mailpit acceptance completed; other instrumented attempts stalled. No clean final run of the exact administrative wrapper. |
| final ordinary-session browser variant | **3/3 consecutive complete journeys passed, then 3/3 with the additional owner-offline assertion** with guest and registered booking, edit, holiday before/after hydration, reschedule, cancellation, owner queue visible within tighter deadlines, reconnect, history and sampled axe/overflow checks. Not a full WCAG audit. |

First runs piped isolated CLI status into copies of the Node suites, translating only loopback ports: API 56321, Mailpit 56324, Next 3102 (3000 already occupied). Local Auth links pointing to 3000 were routed to the test server after checking their local destination. The later sandbox could not use Docker or the administrative CLI status pipe. The final browser variant used the isolated app's **public** configuration, normal signup and Mailpit confirmation; the synthetic owner used their permitted hours, short service and change_booking RPC to move visits into the arrival window instead of administrative clock edits. It retained user-visible assertions, not the private outbox assertion, admin lookup or admin cleanup. Successful variant shops were unpublished; residual synthetic records and test mail remain on that disposable project. Do not reset the original database.

## Reproduce, review and resume

Use [local setup](../architecture/LOCAL_DEVELOPMENT.md) on a **fresh disposable** default-port Docker environment. The original project's fixed name is not isolated by a Git worktree. Never point these fixtures at Book-Wakati.

```sh
npm ci
npm audit --include=dev --audit-level=critical
npm audit --omit=dev
npm run typecheck
npm run lint
npm run build
npm run test:security
npm run test:customers
npm run test:availability
npm run start
# Second terminal, same isolated project and local public env:
npm run test:browser
npm run test:recovery
```

Repeat the browser and security commands three times on a clean and then warm server. In a separate check, interrupt owner connectivity during check-in, restore it and verify the correct next ticket without refreshing the tab. Validate long sessions/token refresh on protected staging before release.

**Git handoff:** the worktree branch contains the first three commits through cf69cb4. Later sandbox permissions blocked the shared Git index, not workspace file edits. The owner forms, queue list and documentation are in the worktree and separately committed on the same branch name in an isolated local clone. The incremental bundle contains the entire checkpoint after f3b1fbd. To review without altering this worktree, in a separate clean clone containing f3b1fbd:

```sh
git bundle verify <path-to-WAKATI_CHECKPOINT_02.bundle>
git fetch <path-to-WAKATI_CHECKPOINT_02.bundle> refs/heads/agents/wakati-audit-infrastructure-improvements:refs/heads/review-checkpoint-02
git log --oneline --reverse f3b1fbd..review-checkpoint-02
git diff --check f3b1fbd..review-checkpoint-02
git diff f3b1fbd..review-checkpoint-02
```

Do not replay the commits over identical uncommitted changes. No shared branch move or automatic merge. A pre-existing generated next-env.d.ts development-path change was preserved and excluded from the checkpoint. [Work log](ENGINEERING_WORK_LOG.md), [next actions](NEXT_ACTIONS.md), [request lifecycle](../architecture/REQUEST_LIFECYCLE.md) and [release gates](RELEASE_READINESS.md) were updated for this handoff. Next increment: run the unchanged admin-backed browser suite against this final revision and verify longer disconnects and token expiry before considering further feature work.
