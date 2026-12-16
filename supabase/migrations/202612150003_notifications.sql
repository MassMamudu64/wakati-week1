create table public.notifications (
 id uuid primary key default gen_random_uuid(),
 appointment uuid not null references public.appointments on delete cascade,
 kind text not null, starts timestamptz not null,
 available timestamptz not null default now(), attempts int not null default 0
);
alter table public.notifications enable row level security;
revoke all on public.notifications from public,anon,authenticated;
grant all on public.notifications to service_role;
create function public.notify_booking() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.notifications(appointment,kind,starts)
 values(new.id,case when new.cancelled then 'cancelled' when tg_op='INSERT' then 'confirmed' else 'rescheduled' end,new.starts);
 return new;
end $$;
create trigger booking_mail after insert or update of starts,cancelled on public.appointments
 for each row execute function public.notify_booking();
create function public.claim_notification() returns setof public.notifications
language sql set search_path='' as $$
 update public.notifications set attempts=attempts+1,available=now()+interval '5 minutes'
 where id=(select id from public.notifications where available<=now() and attempts<5
 order by available limit 1 for update skip locked) returning *
$$;
revoke all on function public.claim_notification from public,anon,authenticated;
grant execute on function public.claim_notification to service_role;
