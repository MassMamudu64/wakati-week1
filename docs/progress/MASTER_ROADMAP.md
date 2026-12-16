# MASTER ROADMAP

| Scope | Status | Evidence |
|---|---|---|
| Owner registration, confirmation, sign-in/out, onboarding, service creation | VERIFIED | Local Edge + Auth + Mailpit |
| Service updates and deactivation, independent sessions, private tables and mutations | VERIFIED | Local Supabase integration and grant checks |
| Public service catalog, weekly hours, slots, form, receipt and owner dashboard | VERIFIED | Edge and database suite |
| Overlap rejection, owner-only changes and release on cancellation | VERIFIED | Concurrent RPCs and two tenants |
| Appointment check-in, FIFO, ticket state, estimate, completion, cancellation | VERIFIED | Concurrent actions, isolation and arrival-window tests |
| Owner Realtime, customer polling, refresh and offline recovery | VERIFIED | Owner and foreign subscriptions; Edge reconnect |
| Confirmation content, local mail capture and database lease | VERIFIED | Mailpit HTTP and disposable SQL replay |
| Production SMTP, retries and sender configuration | IMPLEMENTED — UNVERIFIED | No production transport exercised |
| Desktop and mobile integration, accessibility | VERIFIED | Sampled Edge views only; see report |
| Release assessment | VERIFIED | Local inventory and risk review complete |
| Production release | BLOCKED | See final report |

Customer application: VERIFIED locally; see [customer roadmap](CUSTOMER_APP_ROADMAP.md). Production release remains BLOCKED.

Business availability and customer scheduling: VERIFIED locally. [Rules and workflow](../AVAILABILITY.md).
