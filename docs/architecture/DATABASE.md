# Database contracts at 5f739d2

Eight ordered [migrations](../../supabase/migrations/). Later definitions supersede earlier ones. No SQL changed in the dependency checkpoint.

| Version | Effect and trust boundary |
|---|---|
| 202611230001 | Auth insert creates profile. Unique business per owner and unique slug. Owner membership created by trigger; membership labels do not grant UI administration. Service duration 5–480 min. Self/owner RLS. |
| 202612030001 | Revoke broad table and sequence privileges; regrant owner/profile operations subject to RLS. |
| 202612150001 | Weekly hours PK per business/weekday. Composite service FK binds appointment to business. Active intervals are half-open timestamptz ranges; GiST exclusion per business prevents overlap. Public catalog/slots/reserve, no anonymous table reads. |
| 202612150002 | Queue appointment unique, business/state/number index and partial unique serving index. Lock arrival and business, order waiting by ticket number, reject changes after check-in. Owner SELECT via RLS and Realtime publication. |
| 202612150003 | Transactional booking notification trigger; private outbox, claim restricted to service role. |
| 202612160001 | Customer flag fixed at registration, profile update limited to display name. Owner-only business insert. Verified customer binding, contact/shop rate locks and indexes, customer agenda index, discovery, scoped receipt/check-in wrappers, self-management, queue broadcast and unique event index. |
| 202612160002 | Moving appointment ignored in slot search only for owner or bound customer. Claim skips locked, exhausted or dispatch-started jobs. Five-minute lease; worker separately fences each dispatch. |
| 202612160003 | Owner invoker RPC atomically replaces week and updates zone, horizon, gap, closures. Public calendar limited to published businesses. Latest slots apply local dates, real-time DST stepping and gap; advisory lock serializes buffer enforcement. |

**Invariants.** One shared capacity, not one per service or chair. Weekly times are wall times in the business zone, starts and ends are instants. A closure does not move existing visits. Public security-definer projections need explicit scope inside SQL; RLS alone is not proof for those functions. Internal snapshot/enqueue helpers are revoked from API roles. Guest receipt UUIDs are bearer credentials. A service-role client belongs only in controlled test or worker processes.

**Verification.** Fresh local Supabase: eight versions, RLS enabled on all eight public tables, queue published. [Replay](../../tests/replay.ps1) also checks dangerous grants and a booking/lease against stub Auth. These are not an exhaustive effective-privilege audit or hosted history check. Compare hosted roles, function owners, execute grants, policies, extensions, publication and trigger definitions before promotion. See [infrastructure](../progress/INFRASTRUCTURE_AUDIT.md).
