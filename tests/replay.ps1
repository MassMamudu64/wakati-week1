$ErrorActionPreference='Stop'
$dbName='wakati_check_'+[guid]::NewGuid().ToString('N')
docker exec supabase_db_wakati-week1 createdb -U postgres -T template0 $dbName
if ($LASTEXITCODE -ne 0) {throw 'create failed'}
try {
$base=@'
create schema extensions;
create schema auth;
create table auth.users(id uuid primary key, raw_user_meta_data jsonb,email text,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql as $$select null::uuid$$;
create publication supabase_realtime;
alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
'@
$test=@'
do $$
declare u uuid:=gen_random_uuid(); b uuid; s uuid; a uuid;
begin
 if exists(select from pg_class where relnamespace='public'::regnamespace and relkind='r' and
 (not relrowsecurity or has_table_privilege('anon',oid,'select') or has_table_privilege('authenticated',oid,'truncate'))) then raise exception 'unsafe grant'; end if;
 insert into auth.users values(u);
 insert into public.businesses(owner_id,name,slug) values(u,'Test','test') returning id into b;
 insert into public.services(business_id,name,duration_minutes) values(b,'Test',30) returning id into s;
 insert into public.hours values(b,extract(dow from current_date+1),'09:00','17:00');
 select public.reserve('test',s,(current_date+1)+time '09:00','Test','test@example.com') into a;
 if (select appointment from public.claim_notification()) is distinct from a then raise exception 'outbox failed'; end if;
 if exists(select from public.claim_notification()) then raise exception 'lease failed'; end if;
end $$;
'@
$all=$base+[Environment]::NewLine
foreach ($file in (Get-ChildItem supabase/migrations/*.sql | Sort-Object Name)) {
  $body=Get-Content $file.FullName -Raw -Encoding UTF8
  if ($body -match '^\s*begin;') { $all+=$body+"`n" }
  else { $all+="BEGIN;`n"+$body+"`nCOMMIT;`n" }
}
($all+$test) | docker exec -i supabase_db_wakati-week1 psql -q -v ON_ERROR_STOP=1 -U postgres -d $dbName
if ($LASTEXITCODE -ne 0) {throw 'replay failed'}
Write-Output 'Fresh schema, grants, booking and mail lease passed'
} finally {docker exec supabase_db_wakati-week1 dropdb -U postgres $dbName}
