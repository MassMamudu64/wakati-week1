# Wakati design handoff — Minnesota pilot

[Verified baseline: 5ba62a2](../progress/CHECKPOINT_02_FINALIZATION.md). No UI changes in finalization. Preserve guest booking and the distinction between an appointment and a checked-in place in line. Current capacity is shared; do not advertise independent walk-in intake or staff-specific schedules.

## Read in journey order

| Area | Current implementation | Design implications |
|---|---|---|
| Entry | [Layout](../../src/app/layout.tsx), [account](../../src/app/account/page.tsx) | Customer account and authentication links differ from owner controls. Business sign-in disappears below 680px. Keep a discoverable business entry without exposing administrative navigation to customers. |
| Booking | [Server page](../../src/app/book/%5Bslug%5D/page.tsx), [form](../../src/app/book/%5Bslug%5D/form.tsx), [calendar](../../src/lib/calendar.ts) | Service and business date → closure explanation or time search → radio slots and details → review/edit → confirm. Preserve early native selections, disabled closed-day search, fieldsets and offset labels. A next working day is not a guaranteed opening. The first slot is preselected; the review shows an ISO day and does not move focus to the new step. |
| Waiting | [Receipt](../../src/app/confirmation/%5Bid%5D/page.tsx), [visit](../../src/app/visit.ts), [live updates](../../src/app/live.tsx) | Distinguish booked, waiting, serving and finished visits. Position and duration-based estimates are not countdowns. Prioritize position, estimated wait and a truthful last-update/offline message; never infer completion from a lost connection. |
| Owner | [Overview](../../src/app/dashboard/page.tsx), [services](../../src/app/dashboard/services/page.tsx), [availability](../../src/app/dashboard/availability/editor.tsx), [save feedback](../../src/app/dashboard/save-form.tsx), [tickets](../../src/app/dashboard/queue/tickets.tsx) | Navigation wraps without a clear active state. Configured services include inactive ones. Later prioritize today’s appointments, waiting count and next action over configuration counts. Keep save feedback; align UTC rescheduling with business-local display before pilot. |

## Existing visual language

[Global styles](../../src/app/globals.css): Arial/Helvetica, 1.5 line height, 1060px shell, #f5f8f8 canvas, #152d31 ink, white 14px-radius cards, 25/16px padding, #087980 actions with 8px corners, 44px controls and 3px #a04500 focus ring. [Customer styles](../../src/app/customer.css): 720px column, #00676a primary, #103f40 hero, #a6ead6 accent, #922f30 danger and fluid 32–48px headings versus 32/27px owner headings.

Reuse native inputs, cards, buttons, status text and existing pending/save patterns. Colors are literals, not a shared semantic token API. Breakpoints vary across 480/650/680/800px. Consolidate only as touched and check contrast, zoom, focus and wrapping; automated samples are not screen-reader verification.

## First increment: make review and edit unambiguous

Keep the change inside the booking form and scoped customer styles. Show business, service, duration, readable weekday/date and business-local time with offset immediately above confirmation. Format the calendar day without converting midnight UTC to the previous Minnesota day. Reuse the existing time formatter. Move focus to the review heading on entry and back to the chosen time on Edit; avoid duplicate live announcements. Preserve entered details and a clear guest path.

Do not change query parameters, slot values, role checks, server actions, receipt access, availability rules or subscriptions. Review must not reserve a slot. The server remains authoritative on confirmation.

Extend the [browser suite](../../tests/browser.mjs) for keyboard Review → Edit → Review, focus order, retained values and no write before confirmation. Check 320px, 375px, desktop and 200% zoom, guest and signed-in paths, Chicago DST offsets and closure selection before hydration. Manually verify one understandable screen-reader announcement per step. Ask consenting Minneapolis–Saint Paul shop customers to state where and when they booked and whether they are already in line; treat comprehension as a pilot question, not a measured outcome.
