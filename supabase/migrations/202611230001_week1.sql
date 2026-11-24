-- Wakati Week 1: business-owner-only MVP permissions.
-- Apply to a NEW Supabase project. Review before changing a shared database.
create extension if not exists pgcrypto;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text,
 created_at timestamptz not null default now()
);
create table public.businesses (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete restrict,
 name text not null check (char_length(trim(name)) between 2 and 100),
 slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 timezone text not null default 'UTC',
 created_at timestamptz not null default now(),
 unique (owner_id) -- one business per owner in Week 1
);
create table public.business_memberships (
 business_id uuid not null references public.businesses(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check (role in ('owner','admin','operator')),
 created_at timestamptz not null default now(),
 primary key (business_id,user_id)
);
create table public.services (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 name text not null check (char_length(trim(name)) between 2 and 100),
 description text not null default '' check (char_length(description) <= 500),
 duration_minutes integer not null check (duration_minutes between 5 and 480),
 active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index services_by_business on public.services(business_id,created_at desc);

create function public.create_profile_for_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 insert into public.profiles(id) values (new.id);
 return new;
end; $$;
create trigger new_user_profile after insert on auth.users
for each row execute function public.create_profile_for_new_user();

create function public.add_owner_membership() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 insert into public.business_memberships(business_id,user_id,role) values (new.id,new.owner_id,'owner');
 return new;
end; $$;
create trigger business_owner_membership after insert on public.businesses
for each row execute function public.add_owner_membership();

create function public.touch_service_update() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at=now(); return new; end; $$;
create trigger services_touch before update on public.services
for each row execute function public.touch_service_update();

alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_memberships enable row level security;
alter table public.services enable row level security;

create policy profile_read_self on public.profiles for select to authenticated
 using ((select auth.uid())=id);
create policy profile_update_self on public.profiles for update to authenticated
 using ((select auth.uid())=id) with check ((select auth.uid())=id);

create policy business_owner_select on public.businesses for select to authenticated
 using (owner_id=(select auth.uid()));
create policy business_owner_insert on public.businesses for insert to authenticated
 with check (owner_id=(select auth.uid()));
create policy business_owner_update on public.businesses for update to authenticated
 using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));

-- Memberships intentionally read-only for owners in Week 1; changes happen only via trusted trigger.
create policy memberships_owner_read on public.business_memberships for select to authenticated
 using (exists (select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));

create policy service_owner_read on public.services for select to authenticated
 using (exists (select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
create policy service_owner_insert on public.services for insert to authenticated
 with check (exists (select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
create policy service_owner_update on public.services for update to authenticated
 using (exists (select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())))
 with check (exists (select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
-- No anonymous read or delete policies in Week 1.

revoke all on public.profiles,public.businesses,public.business_memberships,public.services from anon;
grant select,update on public.profiles to authenticated;
grant select,insert,update on public.businesses to authenticated;
grant select on public.business_memberships to authenticated;
grant select,insert,update on public.services to authenticated;
