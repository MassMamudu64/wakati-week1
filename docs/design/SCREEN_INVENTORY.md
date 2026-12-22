# Route and state inventory

All paths below are App Router routes under [src/app](../../src/app). Shared header uses validated profile routing.

| Route | Behavior and states |
|---|---|
| / | Search, shop cards, paging, empty results, retry, owner entry. No separate marketing site. |
| /register, /login, /recover, /auth/confirm, /session | Owner and customer variants, verification, reset and account lookup failures. Confirmation is a handler. |
| /onboarding | Business name, slug, zone, creation errors. |
| /dashboard | Snapshot counts, hours and next appointment; missing calendar distinguished from open. |
| /dashboard/services, /dashboard/availability | Active services, duration, save notices, weekly editor, closures, real slot preview. |
| /dashboard/appointments, /dashboard/queue | Manage future bookings, empty list, call next, complete, authorized live refresh. |
| /book/[slug] | Native date/closures, service radios, search pending, empty slots, details, review, reserve failures. |
| /confirmation/[id] | Confirmed, check-in refusal, waiting, serving, stale/retry, completed or cancelled. |
| /account | Profile, upcoming and past visits, management links and empty history. |

[Capture coverage](BEFORE_AFTER_REVIEW.md) is representative, not every route. Authentication, history and editors rely on functional coverage rather than separate visual goldens.
