# Twin Cities pilot protocol

**Proposal only. No recruitment, launch or commitments.** Start with 10–12 discovery interviews split across Minneapolis and Saint Paul. Include solo barbers, salons, braiders and nail professionals, a mix of paper/text and software users, and operators who decline to switch. Use public business channels or opt-in referrals only after outreach authorization. Do not scrape client lists. Offer interpreters; separate interview, observation and pilot consent. Explain purpose, voluntary exit, retention and deletion. No recording by default.

## Interview before showing the product

1. Walk through yesterday: typical appointments/day, walk-ins, check-in order, peak waits, customers who left, interruptions and how delays were communicated. Ask for a recent example without names.
2. Who manages the schedule? How many staff/chairs, simultaneous visits, breaks, add-ons, late arrivals and exceptional closures? What makes an estimate misleading?
3. How are bookings, changes, reminders and no-shows handled? Estimate counts with a time period; distinguish logs from recall. What channels, languages and accessibility options do customers prefer?
4. What software and monthly costs, fees, deposits and integrations are essential? What would prevent switching? Ask preferred payment model and budget before offering a price.
5. Observe unaided publishing, mobile guest booking, arrival, call-next and a delay using fictitious data. Compare against the current method. Ask what they would keep or remove and whether they would actually continue at disclosed terms.

## Design and decision rules

Recruit **3–5 consenting single-capacity businesses** after [release gates](../progress/RELEASE_READINESS.md) and privacy review. First conduct supervised synthetic staging rehearsals. Capture one comparable baseline week and four pilot weeks, recording shop hours and disruptions. Use one source of truth per appointment block, an owner-managed fallback and daily reconciliation. No double entry into competing live calendars. No walk-in promise: simulate mixed arrivals until a tested intake policy exists. Stop on unauthorized data visibility, lost or duplicate bookings, wrong-day reservations or inability to reconcile. Pause intake, notify the responsible operator, preserve evidence without contact details and follow recovery procedures.

| Hypothesis | Observation that would support or contradict it |
|---|---|
| Booking + waiting | Compare status questions per served visit and abandonment against baseline. |
| Simple setup | Observe minutes to first booking, prompts needed and incorrect published hours. |
| Mobile guest | Compare unaided completion and requests for help versus the incumbent channel. |
| Multilingual | Record voluntary language preference and comprehension with reviewed translations; don't infer language by name. |
| Transparent estimates | Compare shown estimates to actual service start and ask whether ranges would be clearer. |
| Walk-in coordination | Rehearse late arrivals and walk-ins; track collisions, overrides and perceived fairness. |
| Understandable price | Compare flat versus per-user preferences; record explicit acceptance/refusal of the same priced continuation, not a hypothetical yes. |
| Owner controls | Observe correct closure, cancellation and call-next without coaching. |

## Measurement definitions — targets, not results

Use aggregate counts by shop/week and report numerators, denominators, sample size and missing data. No raw receipt URLs, emails or names in telemetry. Use consented pseudonymous IDs only where necessary, not email matching. Separate guests from registered users. Current schemas do not capture all these events; use approved observation sheets or implement reviewed instrumentation first.

| Indicator | Definition |
|---|---|
| Booking completion | Unique confirmed attempts / unique starts at service selection; deduplicate retries. |
| Activation | Median elapsed minutes from first setup to first successful business booking; separately list non-activators. |
| Appointment errors | Wrong, lost or duplicate confirmations / audited confirmations; count failed attempts separately. |
| Queue accuracy | Displayed positions matching observed order / sampled positions; median absolute error between estimate and minutes to service. |
| Owner weekly activity | Owners managing at least one booking or queue transition / enrolled owners each week. |
| Repeat booking | Consenting customers booking again within 28 days / eligible first bookers with full follow-up; mark unlinked guests unknown. |
| No-show | Owner-verified unattended noncancelled visits / due noncancelled visits; missing check-in alone is insufficient. |
| Satisfaction | Voluntary post-visit 1–5 rating distribution and response rate. |
| Retention / pay | Week-four active businesses / enrolled; businesses accepting specific paid terms / businesses offered, with refusal reasons. |

Proposed continuation screen: zero isolation or booking-integrity incidents, ≥90% observed completion and position accuracy, and a majority of enrolled owners active in week four and willing to continue at a stated price. Review each failure and all withdrawals even if thresholds pass. Small cohorts guide another test, not a market-wide forecast. No external charge or agreement without approval.
