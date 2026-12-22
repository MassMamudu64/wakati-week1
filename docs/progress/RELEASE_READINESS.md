# Release decision · 2026-12-22

**NO-GO for public release or live-data pilot.** No deployment authorized. [Actual checks](ENGINEERING_WORK_LOG.md) · [defects](../audit/WAKATI_SYSTEM_AUDIT.md)

| Gate | Evidence / exit condition |
|---|---|
| Critical dependencies and security | Patched local lock audits clean; hosted build still baseline. Review effective privileges, abuse limits, receipt handling and all critical findings before approval. |
| Tenants, customers, concurrency | Local tests passed including independent sessions, foreign denial and overlap/buffer races. Repeat on isolated staging with hosted-equivalent grants. |
| Authentication | Local owner setup and customer recovery passed. Verify both roles, confirmation callbacks, rejected requests, logout, expiration, refresh, owner reset and no administrative UI on unknown role. |
| Migration consistency | Both disposable replays passed. Compare hosted versions and actual objects; local original ledger differs. No automatic repair. |
| Journeys / Realtime | Holiday message failed; initial owner event assertion failed then passed. Require consistent cold/warm tests, complete owner/customer/guest journeys, offline recovery and staging evidence. |
| Recovery / operations | Rehearse backup restore and rollback; demonstrate alert ownership, privacy-safe logging and operational dashboards. |
| Notifications | Prove scheduling, sender authorization, receipt safety, delivery, bounce, lease expiry and ambiguous-send reconciliation in controlled staging. |
| Accessibility / compliance | Complete mobile keyboard and screen-reader checks, document remediation, legal applicability, processor roles, retention, privacy notice and participant consent. |

A clean build cannot waive a gate. Capture date, environment, revision, operator and redacted results at each retest. No real users until the relevant controls are verified.
