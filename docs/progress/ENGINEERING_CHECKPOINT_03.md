# Checkpoint 03 · Mobile booking and waiting

Local branch `agents/wakati-checkpoint-03` from c2a6ef0. Review with `git diff c2a6ef0..HEAD`. No database, permission, deployment or dependency changes.

## Evidence

375px Edge, synthetic Chicago studio and guest, separate fixture runs:

| Screen | Before | After |
|---|---|---|
| Service and date | [Picker](checkpoint-03/before-picker.png) | [Picker](checkpoint-03/after-picker.png) |
| Review | [Summary](checkpoint-03/before-review.png) | [Summary](checkpoint-03/after-review.png) |

## Read in request order

1. [Booking page](../../src/app/book/%5Bslug%5D/page.tsx): distinguish catalog failure from an empty catalog. GET retains service and business calendar day; the server obtains real slots. Reserve still rechecks identity and validates input before the database decides whether the slot is free.
2. [BookingForm and Review](../../src/app/book/%5Bslug%5D/form.tsx): expanded hours pushed date selection down; hours now disclose on demand. Keep the native date hydration fix and closed-day explanations. Reject whitespace-only names before review. The old ISO summary depended on context outside the card and removed the focused button. Review now focuses its heading, groups business, service, duration and date, and Edit returns focus to the checked radio without losing details. Only Confirm submits; existing pending feedback remains. Format the actual instant in the catalog zone with the existing offset formatter, not browser midnight or a hardcoded Central offset.
3. [Customer styles](../../src/app/customer.css): compact time grid, visible selection focus, high-contrast appointment panel and long-contact wrapping using existing colors.
4. [Confirmation](../../src/app/confirmation/%5Bid%5D/page.tsx): a failed wait_status read previously resembled a missing visit. Now offer retry; distinguish booked from checked in. Show position and estimated minutes only when returned. [Freshness](../../src/app/confirmation/%5Bid%5D/freshness.tsx) dates successful authorized reads, not broadcasts. Offline and reconnect warnings are polite live regions. After 35 seconds without a new read (over two polling periods), warn of delay. Keep changing timestamps outside the live region. [Live](../../src/app/live.tsx) still handles invalidation, online refresh, polling and disposal.
5. [Browser regression](../../tests/browser.mjs): America/Chicago fixture, readable date and offset, keyboard heading and Edit focus, retained email, overflow and axe checks at 320/375/768/1280px on review, timestamp and offline warning. Existing guest, account, holiday, mail and owner/customer queue assertions retained.

## Verification

Fresh local Docker project wakati-cp03, eight migrations, synthetic fixtures only. Scratch archive plus changed sources, npm ci, loopback API 57321, Mailpit 57324, app and callbacks localhost:3103, inspector 8185. Test copy adjusted for loopback ports and screenshot capture. Port 58322 was unavailable; two premature browser launches before server readiness returned connection refused. After startup, baseline and revised browser runs each passed once. No assertion failures.

- Passed: npm run typecheck, npm run lint, npm run build, npm audit --include=dev (zero reported).
- Passed: npm run test:security, test:customers, test:availability (including DST), test:recovery and test:browser. Run each with npm run in an isolated setup as in [Checkpoint 02](CHECKPOINT_02_FINALIZATION.md); wait for the production-mode local server before browser tests.
- Limits: automated serious/critical axe checks and keyboard focus are not spoken-output verification. No physical-device, extended stale timer, hosted or production delivery sign-off. Only review received the full width matrix. No independent walk-ins or new queue estimates.

Next: verify VoiceOver and TalkBack reading order and announcements on real devices, then refine time selection and search progress on long schedules. Keep [release gates](RELEASE_READINESS.md) separate.
