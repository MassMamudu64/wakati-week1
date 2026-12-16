-- Exclude the existing interval only for its verified customer or owner.
create or replace function public.slots(shop text, item uuid, day date, moving uuid default null)
returns table(slot timestamptz) language sql stable security definer set search_path='' as $$
 select t from public.businesses b join public.services s on s.business_id=b.id
 join public.hours h on h.business_id=b.id and h.weekday=extract(dow from day)
 cross join lateral generate_series((day+h.opens) at time zone b.timezone,
 (day+h.closes) at time zone b.timezone - make_interval(mins=>s.duration_minutes), interval '15 minutes') t
 where b.slug=shop and s.id=item and s.active and t>now() and t<=now()+interval '90 days'
 and not exists(select from public.appointments a where a.business_id=b.id and not a.cancelled
 and (a.id is distinct from moving or (b.owner_id is distinct from auth.uid() and (a.customer_id is null or a.customer_id is distinct from auth.uid())))
 and tstzrange(a.starts,a.ends,'[)') && tstzrange(t,t+make_interval(mins=>s.duration_minutes),'[)'))
$$;

-- A lease can expire before SMTP accepts a message. Fence handoff separately.
alter table public.notifications add column dispatch_started timestamptz;
create or replace function public.claim_notification() returns setof public.notifications
language sql set search_path='' as $$
 update public.notifications set attempts=attempts+1,available=now()+interval '5 minutes'
 where id=(select id from public.notifications where available<=now() and attempts<5 and dispatch_started is null
 order by available limit 1 for update skip locked) returning *
$$;
notify pgrst,'reload schema';
