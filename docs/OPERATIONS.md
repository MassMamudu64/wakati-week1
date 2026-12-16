# Wakati MVP operations

## Reproduce locally

Use Node 22.22+, npm ci, Docker Desktop, Supabase CLI (local dependency) and Edge.
Start local Supabase with npx supabase start. On a fresh database apply the eight migrations once in filename order using the CLI. Existing working database: the three December 15 and three December 16 files were applied via transactional psql; compare the catalog to migration history before any CLI migration. Do not reset a populated database.
Use the local API URL and anonymous key in .env.local and http://localhost:3000 for NEXT_PUBLIC_SITE_URL. Never put a service key in a public variable.
Run npm run lint, npm run typecheck, npm run build, npm run test:security, npm run test:customers and npm run test:availability.
With npm run dev on localhost:3000 against that same local stack, run npm run test:browser and npm run test:recovery. The test registers and confirms a synthetic owner, uses desktop and 375px mobile contexts, advances a synthetic appointment into its arrival window and submits a synthetic message to Mailpit on 54324. Test users cascade through business fixture cleanup; Mailpit retains the synthetic message. Never run against shared or production data.

## Deployment preparation only

- Use separate staging and production projects. Back up and rehearse restore. Verify auth triggers, btree_gist, publication membership, RLS and function grants after clean migration. Confirm public catalog exposes only active services for businesses with hours. Check no broader grants or extra policies exist.
- Configure NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and HTTPS NEXT_PUBLIC_SITE_URL before build. Register exact /auth/confirm and /auth/confirm?type=recovery callback URLs and confirmation template in Supabase Auth. Serve npm run build output via npm start behind HTTPS. Run application and worker separately.
- For a private Node worker only, supply SUPABASE_SERVICE_ROLE_KEY, SMTP_URL (smtps://), MAIL_FROM and the same project/site URLs. Run npm run mail periodically; each invocation drains at most 25 jobs. No scheduler created. Monitor failed exits, age of available rows and attempts >= 5. Resolve transport problems before requeuing failed rows. The five-minute lease allows retry before dispatch or after explicit SMTP rejection. A non-null dispatch_started after a crash or ambiguous SMTP response blocks automatic resends. Reconcile the stable Message-ID against provider logs before any manual retry. Configure sender authentication, recipient abuse controls and bounce handling before enabling real mail.
- Protect appointment links as credentials. Suppress path parameters, email, cookies, authorization headers and bodies in logs and analytics. Enforce edge abuse limits on public RPCs as well as Next actions. Monitor failed auth, exclusion conflicts, booking latency, queue lag and mail failures by code only.
- Smoke test two unrelated tenants, anonymous access, cancellation, timezone/DST boundaries, offline recovery, duplicate delivery and concurrent reservations in staging. Confirm accessible keyboard operation and screen-reader announcements. Stop rollout on any isolation or integrity failure. Roll back application and worker together; preserve reservations and use reviewed forward repairs rather than dropping tables.

Run tests/replay.ps1 from the repository root with local Docker access for a fresh-schema regression. It creates and drops only its own random database with stub Auth objects. It does not alter the project database or migrate the CLI ledger.

For weekly hours, date exceptions and capacity rules see [Availability](AVAILABILITY.md).
