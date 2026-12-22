# Where to make a change

| Concern | Start here | Regression |
|---|---|---|
| Entry, recovery, role routing | [access](../../src/app/access.tsx), [actions](../../src/app/actions.ts), [guards](../../src/lib/auth.ts), [recovery](../../src/app/recover/page.tsx) | browser, recovery, customers |
| Owner operations | [dashboard](../../src/app/dashboard/), [Zod inputs](../../src/lib/validation.ts) | security, availability, browser |
| Customer booking and visit display | [book](../../src/app/book/), [calendar helpers](../../src/lib/calendar.ts), [visit labels](../../src/app/visit.ts), [account](../../src/app/account/page.tsx) | customers, browser |
| Authorization and scheduling invariants | [database inventory](DATABASE.md), [migrations](../../supabase/migrations/) | disposable replay, security, customers, availability |
| Delivery | [mail adapter](../../scripts/mail.mjs), [operations](../OPERATIONS.md) | scoped fake delivery in customers and Mailpit in browser; not provider proof |
| Dependency resolution | [manifest](../../package.json), [lock](../../package-lock.json), [CI](../../.github/workflows/ci.yml) | audit old/new manifests, clean install, lint, types, build, functional suites |

Preserve server actions for workflows, components for interaction and PostgreSQL for concurrency/tenant invariants. Put shared pure rules in the existing library rather than duplicating SQL enforcement in UI. The root README describes the initial milestone only; don't provision from the first migration alone.
