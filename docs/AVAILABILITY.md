# Wakati availability

## Why the original date picker looked empty

The owner editor under Appointments saved one day at a time and defaulted to Sunday. On December 16, 2026, a read-only review of local schedules found published services with Sunday, Monday or both configured, and none with Tuesday through Saturday hours. The live slot function returned openings on configured days. Services at businesses without hours did not appear in the public catalog at all. This explains reproducible empty states, not every possible customer report: elapsed times, occupied intervals and service length can also remove all openings. The previous UI also skipped fetching times for date-only links without a service ID.

## Owner workflow

1. Activate at least one service. Open **Dashboard → Availability**.
2. Check every working day and set one same-day opening interval per day. Unchecked days are closed. Select the business timezone and set days ahead (0–365; 0 means today) and optional break (0–240 minutes).
3. Add closed dates for holidays or exceptions. Remove a date to restore the weekly schedule. Save the whole week. The change is atomic; invalid hours roll back. Closing every day removes the business from discovery without deleting appointments.
4. Choose a service and date under **Preview saved hours**. Preview reads saved settings, not unsaved changes. The public page uses the same slot query. After a reservation, see **Dashboard → Appointments**.

No operating days were inferred or backfilled. Existing reservations retain their original instants even when hours, exceptions or timezones change. Owners must manage those appointments separately.

## Rules and authorization

- The existing businesses and hours rows store the schedule. The save RPC runs with caller privileges, checks the authenticated owner and relies on existing RLS. Private tables remain private. The public calendar returns only published hours, local date bounds and closures inside the booking window.
- The horizon includes the last local calendar date. Starts must be in the future. Slots use a 15-minute grid from opening and the full service must fit. Time advances in real minutes; missing spring times are skipped, and repeated fall times have distinct GMT offsets. Both customer booking and rescheduling show offsets.
- All services share capacity one. Existing uncancelled appointments block overlapping slots, with the configured gap on either side. A break is needed only between appointments. PostgreSQL rechecks the slot on reservation and reschedule. The exclusion constraint protects overlap; a serialized trigger also protects the gap against concurrent requests.
- A working-day suggestion is not a promise of availability. Choose **Find times** to check actual capacity. Guest links remain scoped to status and arrival.

## Local verification

With Docker Supabase and the local app on port 3000, run npm run test:availability, npm run test:security, npm run test:customers and npm run test:browser. The browser flow saves a weekly interval, a holiday and a 21-day horizon, previews 31 possible starts for a 30-minute service from 09:00–17:00, checks closed dates, books an open time and locates the same receipt in the owner's dashboard. Fixtures use temporary identities and clean up only their own records.

The additive [migration](../supabase/migrations/202612160003_availability.sql) was applied transactionally to the local Docker database after disposable replay. It is not in that database's CLI ledger. Do not apply it twice or reset a populated database. See [operations](OPERATIONS.md).
