-- Existing accounts remain owners. Read signup intent once; never trust later metadata edits.
alter table public.profiles add column customer_account boolean not null default false;
revoke update on public.profiles from authenticated;
grant update(display_name) on public.profiles to authenticated;
create or replace function public.create_profile_for_new_user() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,customer_account)
 values(new.id,coalesce(new.raw_user_meta_data->>'intent'='customer',false));
 return new;
end $$;
alter policy business_owner_insert on public.businesses with check (
 owner_id=auth.uid() and exists(select from public.profiles where id=auth.uid() and not customer_account)
);

alter table public.appointments add column customer_id uuid references auth.users on delete restrict,
 add column created_at timestamptz not null default now(),
 add column signal_id uuid not null default gen_random_uuid();
create index customer_agenda on public.appointments(customer_id,starts);
create index booking_frequency on public.appointments(lower(email),created_at);
create index shop_frequency on public.appointments(business_id,created_at);

-- Rate limits are enforced even when callers use PostgREST directly.
create function public.bind_customer() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from public.profiles where id=auth.uid() and customer_account) then
   new.customer_id:=auth.uid();
   select email into strict new.email from auth.users where id=auth.uid() and email_confirmed_at is not null;
 end if;
 new.email:=lower(trim(new.email));
 if new.email !~ '^[a-z0-9._%+~-]+@[a-z0-9.-]+[.][a-z]{2,}$' then raise exception 'Invalid email'; end if;
 perform pg_advisory_xact_lock(10,hashtext(new.email));
 perform pg_advisory_xact_lock(11,hashtext(new.business_id::text));
 if (select count(*) from public.appointments where lower(email)=new.email and created_at>now()-interval '10 minutes')>=6
 or (select count(*) from public.appointments where business_id=new.business_id and created_at>now()-interval '1 minute')>=40
 then raise exception 'Booking limit reached'; end if;
 return new;
end $$;
create trigger attach_customer before insert on public.appointments for each row execute function public.bind_customer();

create function public.discover(term text default '',page_index int default 0)
returns table(slug text,title text,services text[]) language sql stable security definer set search_path='' as $$
 select b.slug,b.name,(array_agg(s.name order by s.name))[1:4]
 from public.businesses b join public.services s on b.id=s.business_id and s.active
 where exists(select from public.hours h where h.business_id=b.id)
 group by b.id having bool_or(strpos(lower(b.name||' '||s.name),lower(left(trim(term),80)))>0)
 order by b.name,b.slug limit 13 offset least(greatest(page_index,0),10000)*12
$$;
grant execute on function public.discover to anon,authenticated;

-- Keep direct table reads owner-only. A signed-in customer gets only their own projection.
alter function public.wait_status(uuid) rename to queue_snapshot;
revoke all on function public.queue_snapshot from public,anon,authenticated;
create function public.wait_status(receipt uuid)
returns table(starts timestamptz,status text,place bigint,estimate bigint,title text,label text,zone text,
 shop text,item uuid,number bigint,signal uuid,can_manage boolean,ends timestamptz)
language sql stable security definer set search_path='' as $$
 select w.*,b.name,s.name,b.timezone,b.slug,s.id,q.number,a.signal_id,
 coalesce(a.customer_id=auth.uid() and a.starts>now() and w.status='booked',false),a.ends
 from public.appointments a join public.businesses b on b.id=a.business_id
 join public.services s on s.id=a.service_id left join public.queue q on q.appointment=a.id
 cross join lateral public.queue_snapshot(a.id) w
 where a.id=receipt and (a.customer_id is null or a.customer_id=auth.uid())
$$;
grant execute on function public.wait_status to anon,authenticated;

alter function public.check_in(uuid) rename to enqueue_arrival;
revoke all on function public.enqueue_arrival from public,anon,authenticated;
create function public.check_in(receipt uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from public.wait_status(receipt)) then raise exception 'Unavailable'; end if;
 perform public.enqueue_arrival(receipt);
end $$;
grant execute on function public.check_in to anon,authenticated;

create or replace function public.change_booking(ticket uuid,destination timestamptz)
returns void language plpgsql security definer set search_path='' as $$
begin
 update public.appointments a set cancelled=destination is null,
 starts=coalesce(destination,a.starts),ends=coalesce(destination+make_interval(mins=>s.duration_minutes),a.ends)
 from public.businesses b,public.services s where a.id=ticket and a.business_id=b.id
 and (b.owner_id=auth.uid() or a.customer_id=auth.uid()) and s.id=a.service_id
 and not a.cancelled and a.starts>now()
 and (destination is null or (destination<>a.starts and destination in
 (select slot from public.slots(b.slug,s.id,(destination at time zone b.timezone)::date,ticket))));
 if not found then raise exception 'Booking unavailable'; end if;
end $$;

-- Broadcast invalidation only: the topic is independent of the private receipt.
create function public.queue_event() returns trigger language plpgsql security definer set search_path='' as $$
declare token uuid;
begin
 insert into public.notifications(appointment,kind,starts)
 select id,'queue-'||new.state,starts from public.appointments where id=new.appointment;
 for token in select a.signal_id from public.appointments a join public.queue q on q.appointment=a.id
 where q.business_id=new.business_id and (q.state in ('waiting','serving') or q.number=new.number)
 loop
   perform realtime.send('{}'::jsonb,'refresh','visit:'||token,false);
 end loop;
 return new;
end $$;
create trigger queue_notification after insert or update of state on public.queue
 for each row execute function public.queue_event();
create unique index one_queue_event on public.notifications(appointment,kind) where kind like 'queue-%';
notify pgrst,'reload schema';
create function public.my_visits() returns table(id uuid,details jsonb) language sql stable security definer set search_path='' as $$
 select a.id,to_jsonb(w) from public.appointments a cross join lateral public.wait_status(a.id) w
 where a.customer_id=auth.uid() order by a.starts
$$;
revoke all on function public.my_visits from public,anon;
grant execute on function public.my_visits to authenticated;
