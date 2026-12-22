# Design pilot · 2026-12-22

Branch agents/wakati-design-pilot in C:/Dev/wakati-week1.worktrees/design-pilot from d04a51c. Original worktree and MVP untouched. No assumption that other automation is integrated. Review git diff d04a51c..HEAD. [Audit](../design/DESIGN_AUDIT.md) · [system](../design/WAKATI_DESIGN_SYSTEM.md) · [comparison](../design/COMPETITOR_UX_COMPARISON.md) · [inventory](../design/SCREEN_INVENTORY.md) · [images](../design/BEFORE_AFTER_REVIEW.md) · [accessibility](../design/ACCESSIBILITY_REPORT.md).

## Reading path (relative to src/app)

- A 4a765e2 globals.css: replace inconsistent surface values with tokens instead of adding a library. Inspect focus and reduced motion.
- B 3a6e4b6 page.tsx and customer.css: explain admission and restore mobile business entry without a second marketing route. Search discover by service and clear empty results.
- C 8951e3c book/[slug]/form.tsx and customer.css: retain service/day/zone at slot selection and show search progress without a new step. Test closures, keyboard edit and submit.
- D 07d6e5a plus ca00954 confirmation/[id]/{page,queue-status,freshness}.tsx, live.tsx and customer.css: wait_status supplies position, not the socket. Broadcast invalidation requests a reread; connection interruption is distinct from offline and delayed reads. Existing 15s fallback remains. Omit nominal-duration forecasts rather than promise a countdown. Test check-in, disconnect, call and complete.
- E ae06c5a dashboard/page.tsx and globals.css: requireBusiness scopes parallel RLS counts and upcoming starts. Compare dates in the business zone across a buffered interval, not fixed UTC midnight. Hours are scheduled, not actual staff presence. Snapshot on page load, not another live channel. Verify empty and populated days; check API row cap before high-volume use.
- F 2d38ddd onboarding/page.tsx, dashboard/{services,availability}/page.tsx: clarify setup order rather than invent a publish step. Check create/edit, saved hours, preview.
- G 1d5c15e dashboard/layout.tsx and globals.css: labeled compact navigation instead of a hidden menu. tests/browser.mjs adds optional synthetic captures and overview/position checks.

## Evidence and limits

Isolated local wakati-cp03 stack, production-mode build, same loopback overrides as [Checkpoint 03](ENGINEERING_CHECKPOINT_03.md). Combined regression gates, not independent certification of intermediate commits. Initial build/type/lint caught a missing queue import; fixed it and wired the subscription callback. Recovery first hit connection refused during rebuild. After correction npm run build, typecheck, lint, test:browser and test:recovery passed. npm run test:security, test:customers and test:availability passed against local Supabase. npm audit --include=dev reported zero. Browser baseline and revised run each passed once. Screenshots are synthetic. No schema, production or deployment changes. Not a release approval.

Next: fixture tests for stale timer, interrupted broadcast without browser offline, multi-person position and Chicago midnight counts. Confirm operator comprehension with pilot interviews.
