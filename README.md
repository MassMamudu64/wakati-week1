# Wakati — Week 1 runnable foundation

**Kickoff:** November 23, 2026 · **Week 1:** November 23–29, 2026  
**Component:** Business admin + authentication + service setup.

## Features included
- Supabase email/password owner signup, login, logout, confirmation callback
- Business onboarding (one owner / one business in Week 1)
- Owner-scoped service create / update / deactivate
- PostgreSQL migrations with owner-only RLS policies and row constraints
- Next.js App Router dashboard and basic CI workflow

Not included yet: customer booking, public service browsing, queues, SMS, billing, staff invitations, analytics.

## Quick start

1. Install Node.js 22 and npm; create a new **Supabase project**.
2. `cp .env.example .env.local` and set your project URL and publishable/anon key. **Never put a service-role key in a `NEXT_PUBLIC_` variable.**
3. In Supabase SQL Editor, run `supabase/migrations/202611230001_week1.sql` **once on a clean project** (or apply with Supabase CLI migrations). Run the schema under appropriate migration/admin privileges.
4. Supabase Auth → URL Configuration: set **Site URL** to `http://localhost:3000`. Add `http://localhost:3000/auth/confirm` as an allowed redirect. Configure the confirmation email template to use a URL of the form `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email` (Supabase templates/configuration may vary).
5. `npm install` then `npm run dev` and open `http://localhost:3000`.
6. Sign up using an accessible email, confirm, create business, add/edit/deactivate a service.
7. Run `npm run lint`, `npm run typecheck`, and `npm run build`.

### Important integration note
Auth email confirmation configuration differs by Supabase project settings. The route here uses the token-hash email OTP flow; configure your template to match. If confirmation is disabled for development, signup may produce an active session directly, but the UI still says to check email. Do not disable confirmation in production just to bypass configuration.

### Deployment / CI
- Deploy to Vercel after local verification, supplying the three environment variables and production callback allowlist.
- Generate and commit `package-lock.json` using `npm install` **before enabling the npm-ci workflow**. Without a lockfile, CI intentionally fails.
- Keep environment secrets out of Git, isolate staging and production Supabase projects, review migrations before applying.
- Set branch protection requiring lint, types, build checks. Add automated auth/RLS integration tests before declaring Week 1 complete.

### Verification tests (manual, until automated integration tests are added)
1. Register account A; confirm email; create business A; add service A.
2. Register account B separately; confirm; create business B; service A **must not appear** in B dashboard.
3. With B's authenticated Supabase client, query/update A's service by ID; read should return no rows, update should not change it.
4. An anonymous Supabase client must not read businesses or services.
5. Try duplicate business slugs; DB unique constraint should reject second attempt.
6. Try duplicate signup / weak password / invalid service duration; behavior should fail safely.
7. Sign out, visit `/dashboard`, verify redirect to `/login`.

### Caveats before real-user pilot
- No tested production deploy, package installation, or live Supabase integration is asserted by this source bundle.
- No production security certification. Apply rate limiting, email abuse protections, production monitoring, backups and automated RLS tests before onboarding businesses.
- This is deliberately an owner-only Week 1 security model. Week 2+ requires dedicated policy design for public booking and staff roles; don't widen `SELECT` policies casually.
- For a production launch review framework/runtime patched versions (Next.js 15 maintenance branch may need upgrades).

## Directory map
```
src/app/                  App Router pages + server actions
src/lib/supabase/         SSR client / middleware session refresh
src/lib/validation.ts     Zod inputs
supabase/migrations/      SQL + RLS
.github/workflows/        CI
```

## Sprint board (Nov 23–29)
- Mon: Bootstrap Next.js/TypeScript and repo.
- Tue: Provision Supabase and apply reviewed schema.
- Wed: Implement auth and callback; test signup/login/logout.
- Thu: Business onboarding and owner policies.
- Fri: Service create/update/deactivate.
- Sat: Dashboard and integration flows.
- Sun: Cross-tenant checks, fixes, document known defects.

**Definition of Done:** an owner can register, confirm email, log in, create a business, manage services, and cannot access another business's records. Automated cross-tenant testing is a release gate before external beta.
