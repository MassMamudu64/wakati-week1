begin;
-- Keep API roles on the minimum table and sequence privileges used in Week 1.
revoke all privileges on table
  public.profiles,
  public.businesses,
  public.business_memberships,
  public.services
from anon, authenticated;
grant select, update on table public.profiles to authenticated;
grant select, insert, update on table public.businesses to authenticated;
grant select on table public.business_memberships to authenticated;
grant select, insert, update on table public.services to authenticated;
revoke all privileges on all sequences in schema public from anon, authenticated;
-- New public objects must receive explicit grants instead of broad API access.
alter default privileges for role postgres in schema public
  revoke all privileges on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all privileges on sequences from anon, authenticated;
commit;
