create table public.queue (
 number bigint generated always as identity primary key,
 appointment uuid unique not null references public.appointments on delete cascade,
 business_id uuid not null references public.businesses on delete cascade,
 state text not null default 'waiting' check(state in ('waiting','serving','done','cancelled')),
 minutes int not null check(minutes>0)
);
create index queue_order on public.queue(business_id,state,number);
create unique index queue_one_serving on public.queue(business_id) where state='serving';
alter table public.queue enable row level security;
revoke all on public.queue from public,anon,authenticated;
grant select on public.queue to authenticated;
create policy queue_owner on public.queue for select to authenticated
 using(exists(select from public.businesses b where b.id=business_id and b.owner_id=auth.uid()));
alter publication supabase_realtime add table public.queue;

-- A receipt is a private bearer capability. Never return other customers or the queue itself.
create function public.check_in(receipt uuid) returns void
language plpgsql security definer set search_path='' as $$
declare a public.appointments;
begin
 select * into strict a from public.appointments where id=receipt and not cancelled for update;
 if exists(select from public.queue where appointment=receipt) then return; end if;
 if now() not between a.starts-interval '30 minutes' and a.ends then
   raise exception 'Outside check-in window';
 end if;
 perform 1 from public.businesses where id=a.business_id for update;
 insert into public.queue(appointment,business_id,minutes)
 values(receipt,a.business_id,ceil(extract(epoch from a.ends-a.starts)/60));
end $$;

create function public.wait_status(receipt uuid)
returns table(starts timestamptz,status text,place bigint,estimate bigint)
language sql stable security definer set search_path='' as $$
 select a.starts,case when a.cancelled then 'cancelled' else coalesce(q.state,'booked') end,
 case when q.state='waiting' then 1+count(p.number) filter(where p.state='waiting') end,
 case when q.state='waiting' then coalesce(sum(p.minutes),0) end
 from public.appointments a left join public.queue q on q.appointment=a.id
 left join public.queue p on p.business_id=q.business_id and p.number<q.number and p.state in ('waiting','serving')
 where a.id=receipt group by a.id,q.number
$$;

create function public.advance_queue(ticket bigint,target text) returns void
language plpgsql security definer set search_path='' as $$
declare shop uuid;
begin
 select b.id into strict shop from public.businesses b join public.queue q on b.id=q.business_id
 where q.number=ticket and b.owner_id=auth.uid() for update of b;
 update public.queue q set state=target where q.number=ticket and q.business_id=shop and (
 (target='cancelled' and q.state in ('waiting','serving')) or
 (target='done' and q.state='serving') or
 (target='serving' and q.state='waiting' and not exists
 (select from public.queue p where p.business_id=shop and p.state='waiting' and p.number<ticket)));
 if not found then raise exception 'Invalid transition'; end if;
end $$;
revoke execute on function public.advance_queue from public,anon;
grant execute on function public.advance_queue to authenticated;
grant execute on function public.check_in,public.wait_status to anon,authenticated;

create function public.lock_checked_in() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from public.queue where appointment=old.id) then raise exception 'Already checked in'; end if;
 return new;
end $$;
create trigger lock_checked_in before update on public.appointments for each row execute function public.lock_checked_in();
