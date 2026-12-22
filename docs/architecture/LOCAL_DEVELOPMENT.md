# Safe local development

Use Node 22.22+, npm 10, Docker Desktop, repository Supabase CLI and Edge. From a clean checkout:

```sh
npm audit --include=dev --audit-level=critical
npm ci
npm audit --omit=dev
npm ls cross-spawn minimatch
npm run lint
npm run typecheck
npm run build
```

CI builds with placeholders from [ci.yml](../../.github/workflows/ci.yml); these are not a test backend. On Windows use npm.cmd if PowerShell blocks npm.ps1. For a baseline audit, extract just package.json and package-lock.json from 5f739d2 into an empty temporary directory and run the first command there. Do not install the affected baseline just to reproduce the advisory.

**Integration:** use a disposable machine or Docker context with the default ports free, no existing project/volumes named wakati-week1 and no live env file. Cloning alone does not isolate Docker: [config](../../supabase/config.jsonc) has a fixed project ID. Start `npx supabase start` there and verify all eight migrations applied. Set only local public URL http://127.0.0.1:54321, its local anon key and site http://localhost:3000 in an ignored .env.local using the [example](../../.env.example). Do not paste CLI status into logs. Verify Mailpit on 54324, no external SMTP and no unrelated app on 3000.

```sh
npm run test:security
npm run test:customers
npm run test:availability
npm run dev
# second terminal, same checkout and isolated environment
npm run test:browser
npm run test:recovery
```

PowerShell: `./tests/replay.ps1` targets the named local PostgreSQL container and creates/drops only a temporary random database. It does not verify hosted Auth. The browser fixture lists local users and moves its own synthetic visits; never point it at shared data. Never reset a populated project. For the alternate ports used during this run see [work log](../progress/ENGINEERING_WORK_LOG.md); unmodified npm scripts target the default project, not that scratch stack.
