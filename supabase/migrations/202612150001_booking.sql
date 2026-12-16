create extension if not exists btree_gist with schema extensions;
set local search_path=public,extensions;
create table public.hours (
 business_id uuid references public.businesses on delete cascade,
 weekday int check(weekday between 0 and 6),
 opens time not null, closes time not null check(closes>opens),
 primary key(business_id,weekday)
);
alter table public.hours enable row level security;
create policy manage_hours on public.hours for all to authenticated
 using(exists(select from public.businesses b where b.id=business_id and b.owner_id=auth.uid()));
alter table public.services add unique(business_id,id);
create table public.appointments (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses on delete cascade,
 service_id uuid not null,
 foreign key(business_id,service_id) references public.services(business_id,id) on delete cascade,
 customer text not null check(length(trim(customer)) between 2 and 100),
 email text not null check(length(email)<=254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
 starts timestamptz not null, ends timestamptz not null check(ends>starts),
 cancelled boolean not null default false,
 exclude using gist(business_id with =, tstzrange(starts,ends,'[)') with &&) where(not cancelled)
);
alter table public.appointments enable row level security;
create policy read_appointments on public.appointments for select to authenticated
 using(exists(select from public.businesses b where b.id=business_id and b.owner_id=auth.uid()));
revoke all on public.appointments,public.hours from public,anon,authenticated;
grant select on public.appointments to authenticated;
grant select,insert,update,delete on public.hours to authenticated;

create function public.catalog(shop text) returns table(title text,zone text,service uuid,label text,minutes int)
language sql stable security definer set search_path='' as $$
 select b.name,b.timezone,s.id,s.name,s.duration_minutes
 from public.businesses b join public.services s on s.business_id=b.id
 where b.slug=shop and s.active and exists(select from public.hours h where h.business_id=b.id)
$$;

create function public.slots(shop text, item uuid, day date, moving uuid default null)
returns table(slot timestamptz) language sql stable security definer set search_path='' as $$
 select t from public.businesses b join public.services s on s.business_id=b.id
 join public.hours h on h.business_id=b.id and h.weekday=extract(dow from day)
 cross join lateral generate_series((day+h.opens) at time zone b.timezone,
 (day+h.closes) at time zone b.timezone - make_interval(mins=>s.duration_minutes), interval '15 minutes') t
 where b.slug=shop and s.id=item and s.active and t>now() and t<=now()+interval '90 days'
 and not exists(select from public.appointments a where a.business_id=b.id and not a.cancelled
 and (a.id is distinct from moving or b.owner_id is distinct from auth.uid())
 and tstzrange(a.starts,a.ends,'[)') && tstzrange(t,t+make_interval(mins=>s.duration_minutes),'[)'))
$$;

create function public.reserve(shop text,item uuid,chosen timestamptz,customer_name text,contact text)
returns uuid language plpgsql security definer set search_path='' as $$
declare receipt uuid;
begin
 insert into public.appointments(business_id,service_id,customer,email,starts,ends)
 select b.id,s.id,trim(customer_name),trim(contact),chosen,chosen+make_interval(mins=>s.duration_minutes)
 from public.businesses b join public.services s on b.id=s.business_id
 where b.slug=shop and s.id=item and chosen in
 (select slot from public.slots(shop,item,(chosen at time zone b.timezone)::date))
 returning id into strict receipt;
 return receipt;
end $$;

-- Null destination means cancellation. Only the owner can change future bookings.
create function public.change_booking(ticket uuid,destination timestamptz)
returns void language plpgsql security definer set search_path='' as $$
begin
 update public.appointments a set cancelled=destination is null,
 starts=coalesce(destination,a.starts),
 ends=coalesce(destination+make_interval(mins=>s.duration_minutes),a.ends)
 from public.businesses b,public.services s
 where a.id=ticket and a.business_id=b.id and b.owner_id=auth.uid() and s.id=a.service_id
 and not a.cancelled and a.starts>now()
 and (destination is null or destination in
 (select slot from public.slots(b.slug,s.id,(destination at time zone b.timezone)::date,ticket)));
 if not found then raise exception 'Booking unavailable'; end if;
end $$;
revoke execute on function public.change_booking from public,anon;
grant execute on function public.change_booking to authenticated;
grant execute on function public.catalog,public.slots,public.reserve to anon,authenticated;
