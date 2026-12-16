-- Keep the original hours table, owner policies and appointment exclusion constraint.
alter table public.businesses
 add column window_days integer not null default 90 check(window_days between 0 and 365),
 add column gap_minutes integer not null default 0 check(gap_minutes between 0 and 240),
 add column closed_dates date[] not null default '{}' check(cardinality(closed_dates)<=366);

create function public.save_availability(shop_id uuid, zone text, horizon int, gap int, holidays date[], week jsonb)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select from pg_catalog.pg_timezone_names where name=zone)
 or jsonb_typeof(week) is distinct from 'array' or jsonb_array_length(week)>7
 or array_position(holidays,null) is not null then raise exception 'Invalid schedule'; end if;
 update public.businesses set timezone=zone,window_days=horizon,gap_minutes=gap,closed_dates=holidays
 where id=shop_id and owner_id=auth.uid();
 if not found then raise exception 'Not authorized' using errcode='42501'; end if;
 delete from public.hours where business_id=shop_id;
 insert into public.hours(business_id,weekday,opens,closes)
 select shop_id,h.weekday,h.opens,h.closes from jsonb_to_recordset(week)
 as h(weekday int,opens time,closes time);
end $$;
revoke all on function public.save_availability from public,anon;
grant execute on function public.save_availability to authenticated;

-- Expose only calendar information for the same published shops as catalog().
create function public.booking_calendar(shop text)
returns table(today date,last_day date,weekdays int[],closures date[],weekly jsonb)
language sql stable security definer set search_path='' as $$
 select d,d+b.window_days,array(select weekday from public.hours where business_id=b.id order by weekday),
 array(select c from unnest(b.closed_dates) c where c between d and d+b.window_days order by c),
 (select jsonb_agg(jsonb_build_object('day',weekday,'opens',opens,'closes',closes) order by weekday) from public.hours where business_id=b.id)
 from public.businesses b cross join lateral (select (now() at time zone b.timezone)::date as d) x
 where b.slug=shop and exists(select from public.catalog(shop))
$$;
grant execute on function public.booking_calendar to anon,authenticated;

-- Enumerate real instants across the local day, then check wall-clock hours.
-- UTC stepping skips nonexistent times and includes both offsets in a repeated hour.
create or replace function public.slots(shop text,item uuid,day date,moving uuid default null)
returns table(slot timestamptz) language sql stable security definer set search_path='' as $$
 with settings as materialized (
 select b.id,b.owner_id,b.timezone,day+h.opens as opening,day+h.closes as closing,
 make_interval(mins=>s.duration_minutes) as duration,make_interval(mins=>b.gap_minutes) as gap
 from public.businesses b join public.services s on s.business_id=b.id
 join public.hours h on h.business_id=b.id and h.weekday=extract(dow from day)
 where b.slug=shop and s.id=item and s.active and not(day=any(b.closed_dates))
 and day-(now() at time zone b.timezone)::date between 0 and b.window_days
 )
 select t from settings b cross join lateral generate_series(
 (b.opening at time zone b.timezone)-interval '3 hours',
 (b.closing at time zone b.timezone)+interval '3 hours'-b.duration,interval '15 minutes') t
 where t>now() and (t at time zone b.timezone)>=b.opening and (t at time zone b.timezone)<b.closing
 and ((t+b.duration-interval '1 microsecond') at time zone b.timezone)<b.closing
 and ((t+b.duration-interval '1 microsecond') at time zone b.timezone)>=b.opening
 -- A clock rollback can leave and re-enter a short working interval.
 and ( ((t+b.duration) at time zone b.timezone)-(t at time zone b.timezone)=b.duration
   or not exists(select from generate_series(t,t+b.duration-interval '1 second',interval '1 minute') m
     where (m at time zone b.timezone)<b.opening or (m at time zone b.timezone)>=b.closing))
 and not exists(select from public.appointments a where a.business_id=b.id and not a.cancelled
 and (a.id is distinct from moving or (b.owner_id is distinct from auth.uid() and
 (a.customer_id is null or a.customer_id is distinct from auth.uid())))
 and tstzrange(a.starts,a.ends,'[)') && tstzrange(t-b.gap,t+b.duration+b.gap,'[)'))
 order by t
$$;

-- The existing exclusion handles overlap. Serialize buffer checks as well so
-- concurrent adjacent requests cannot both win. Do not rewrite old bookings.
create function public.check_booking_gap() returns trigger
language plpgsql security definer set search_path='' as $$
declare buffer interval;
begin
 if new.cancelled then return new; end if;
 perform pg_advisory_xact_lock(11,hashtext(new.business_id::text));
 select make_interval(mins=>gap_minutes) into strict buffer from public.businesses where id=new.business_id;
 if buffer>interval '0' and exists(select from public.appointments a
 where a.business_id=new.business_id and a.id<>new.id and not a.cancelled
 and tstzrange(a.starts,a.ends,'[)') && tstzrange(new.starts-buffer,new.ends+buffer,'[)'))
 then raise exception 'Time unavailable' using errcode='23P01'; end if;
 return new;
end $$;
create trigger enforce_booking_gap before insert or update of starts,ends,cancelled on public.appointments
for each row execute function public.check_booking_gap();
notify pgrst,'reload schema';
