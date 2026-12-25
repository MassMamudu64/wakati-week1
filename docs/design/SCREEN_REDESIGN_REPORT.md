# Screen redesign report

**Local review · Wakati Brand Guidelines v2.0, December 2026.** Start with the [screen comparison viewer](v2/index.html), [route audit](WAKATI_UI_AUDIT.md), [component inventory](COMPONENT_INVENTORY.md) and [developer walkthroughs](../progress/UI_UX_REDESIGN_LOG.md).

| Journey | What changed and why | Source of truth and checks |
|---|---|---|
| Search and book · pp. 3, 10 | A single outcome-led hero, explicit search label, booking buttons, check-in explanation and role-specific links replace competing entry points. The diagram has no interactive or simulated data. | GET search retains 12-item paging and the next-page lookahead from discover. Active services and saved hours determine publication. Checked mobile menu, no matches, valid result and direct booking. |
| Booking · pp. 9, 11 | Service cards show duration and selection. A four-part guide, readable local date and summary reduce the need to recall earlier choices. Desktop sidebar, linked inline phone summary and full review preserve control visibility. | Existing calendar, slots and reserve RPCs. Early holiday selection, loaded holidays, ordinary closures, short days, DST, overlap, gap, review without write, changed time and retained contact on Edit. The database arbitrates conflicts. The first time remains preselected and must be reviewed. |
| Receipt and account · pp. 7, 11 | Only the authorized receipt shows confirmed details and check-in. Personal history distinguishes waiting, confirmed, completed and cancelled. Guests get a private-link explanation. | wait_status and my_visits. Confirmed is separate from arrived. Customer reschedule and cancellation use can_manage and change_booking. Guest or unrelated users do not gain management actions. |
| Waiting · p. 12 | Ticket before service detail, position separate from workload estimate, next action, last read and manual refresh. The estimate can change and is not a countdown. | See state table below. A held-read test advanced the browser clock 36 seconds and restored reads. Both customer and owner offline/reconnect tests passed. |
| Operations · p. 13 | Active navigation, local-day metrics, next customer, openings for one named service, actionable setup state and responsive table. Contact and receipt data are excluded from review images. | Owner role guard, business filters, RLS and existing RPCs. Local snapshot counts are refreshed on navigation. Only the Queue screen subscribes to owner row changes. Verified owner reschedule against the exact database instant, cancellation confirmation and FIFO updates. |
| Setup, hours and services · pp. 9, 13 | Show business details, add a service, define opening hours, then preview. Working-day labels are clickable. Activation, deactivation and destructive actions require explicit decisions. | Existing validation, SaveForm and atomic availability save. Tested creation, service edit, hours, closure, horizon and 31-slot preview. An unpublished business cannot be assumed bookable. |
| Account access · pp. 3, 9, 15 | Entry-specific context, explicit verification step, password help, busy controls and plain failure states. | Same signup intent, server profile guards, verification handler and session termination. Verified both reset paths, missing profile and opposite-role login. |
| Fallbacks · p. 9 | Loading status, contextual unavailable screens, safe return from a missing page and guidance after an uncertain write. | Checked missing route, unknown shop and recovery at all four widths. Production outages and every network edge case were not simulated. |

### Queue state contract

| Server evidence | UI meaning |
|---|---|
| booked, future or in progress | Appointment confirmed. The server accepts check-in only from 30 minutes before the start through the end. No position yet. |
| waiting | Checked in. Place counts waiting tickets. First in line can still mean another customer is in service. Estimate sums nominal durations ahead, including an earlier serving ticket. Omit unknown values or explain unavailability. |
| serving | Now serving. The owner’s Call next action starts service. No separate called event. |
| done | Completed, no active subscription. |
| cancelled | Cancelled. A ticket number distinguishes a removed ticket from an appointment cancellation. No inference that the customer left voluntarily. |
| expired booked visit | Past appointment, without implying service took place. |

### Communications · p. 15

The worker reads the appointment with its service and business zone, renders before the existing dispatch fence, and keeps message IDs, claim, lease, retry, stale-booking suppression and ambiguous-send rules. Include scripts/message.mjs and src/app/tokens.css when packaging the private worker. Running node scripts/message.mjs regenerates the local verification HTML. Supabase controls actual Auth message delivery and text alternatives. The renderer returns text and HTML for verification, but the local Auth template interface consumes HTML. The worker sends both parts for its events.

| Requested notice | Implementation |
|---|---|
| Confirmation, reschedule, cancellation | Existing confirmed, rescheduled and cancelled jobs, each with local date, zone, offset and private link. |
| Queue joined | Existing queue-waiting after valid appointment check-in. |
| Queue next | Preview only. The actual queue-serving means service started. Existing queue-done and queue-cancelled are distinct messages. |
| Reminder | Local template and escaping test only. No reminder scheduler. |
| Welcome | Existing verification email with the original token-hash callback. No second welcome send. |

URLs use the configured origin, HTTPS outside loopback and a UUID receipt. No tracking or third-party image requests. OTP links use the existing authentication handler. **Guest receipts remain reusable bearer URLs.** The app has no signed, expiring receipt scheme. Account-bound receipts still require the bound customer. Do not log, share or treat a receipt as proof of account ownership. Consent, retention, sender identity, bounce handling, safe guest-link lifetime and provider rendering remain release decisions.

### Staging handoff

Review the local commits and [evidence](ACCESSIBILITY_REPORT.md). Retain the [release hold](../progress/RELEASE_READINESS.md). Obtain brand and product approval, then use an authorized protected staging environment with isolated data. Compare migration history, grants and Auth configuration, rerun the role and timing journeys, validate real assistive technology, monitor queue recovery and rehearse rollback. Keep provider mail disabled until separately authorized. This branch changes no migrations, RLS, auth guards, queue broadcast or retry policy. No push, deploy, or live delivery was performed.
