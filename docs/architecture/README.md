# Wakati MVP architecture

**Bookings Made Easy, Waiting Made Clear.** Read the [audit](../audit/WAKATI_SYSTEM_AUDIT.md) for observed behavior rather than treating the Week 1 root README as the current feature list. This is one App Router application, not separate customer and owner services.

```mermaid
flowchart LR
  B[Mobile / desktop browser] --> M[Next.js middleware: session refresh]
  M --> N[Server components, route handler and actions]
  N --> A[Supabase Auth]
  N -->|caller session| P[PostgREST tables and RPCs]
  P --> D[(PostgreSQL: RLS, constraints, triggers)]
  D --> R[Realtime: owner rows / visit invalidations]
  R --> B
  B -->|online or 15 s refresh| N
  D --> O[(Notification outbox)]
  W[Separate private Node worker] -->|claim and fence| O
  W -. delivery not verified .-> S[SMTP]
```

Vercel serves Next.js; the private worker is a separate entrypoint, not a scheduled task in this repository. No browser service-role credential. Visiting a link is not itself proof of account ownership. Read [request lifecycle](REQUEST_LIFECYCLE.md), [database](DATABASE.md), [repository guide](REPOSITORY_GUIDE.md) and [local development](LOCAL_DEVELOPMENT.md).
