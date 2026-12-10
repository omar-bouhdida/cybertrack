# CYBERTRACK database setup

## Requirements

- A fresh Supabase project or local Supabase stack with PostgreSQL 15 or later.
- Standard Supabase `anon`, `authenticated`, and `service_role` roles; `auth`
  and `storage` schemas; `auth.uid()` and `storage.foldername()`; and the
  standard Storage tables and ACLs.
- Apply all migration files in timestamp order using one consistent database
  owner/migration role. The standard Supabase migration role is `postgres`.

The repository includes an unlinked, local-only `supabase/config.jsonc` with
project ID `cybertrack`. No hosted project reference or credentials are
configured. Do not link a hosted project or run a remote push as part of local
validation.

## Local Supabase development

With Docker Desktop running and the Supabase CLI installed, start this local
stack and apply migrations only to its local database:

```powershell
supabase start --workdir C:\cybertrack
supabase migration up --workdir C:\cybertrack
supabase migration list --workdir C:\cybertrack
supabase status --workdir C:\cybertrack
```

Stop the local stack with:

```powershell
supabase stop --workdir C:\cybertrack
```

These commands target the local stack by default. Never use `supabase link`,
`supabase db push`, `--remote`, or a hosted connection for this workflow. Do
not reset a database containing data you need. If migration history contains
versions newer than the local files, stop and follow the version-history
guidance in [DATA_MIGRATION.md](./DATA_MIGRATION.md).

`supabase status` prints local API keys along with service URLs. Keep its full
output private. For future frontend integration, the local public settings
are `VITE_SUPABASE_URL=http://127.0.0.1:54321` and
`VITE_SUPABASE_ANON_KEY=<local anon key from supabase status>`. Store them
only in an ignored `.env.local`; never put a `service_role` key in frontend
configuration. Root `.gitignore` excludes `.env` and `.env.*` other than the
example template, and `supabase/.gitignore` excludes CLI-local state.
Frontend integration is not configured by this database validation.

The generated CLI config disables `db.seed` because all curriculum data is
already seeded by the versioned migration; there is no separate `seed.sql`.
Migrations remain enabled. The stack was validated locally on 2026-12-08:
26 public tables with RLS, 5 phases, 100 missions, 300 mission tasks, and all
eight migrations recorded. PostgreSQL, Auth, Storage, PostgREST, Kong, Studio,
Realtime, and Analytics were running; the optional Vector log-router was
restarting because its container could not reach Docker Desktop's host API.
Do not expose Docker's unauthenticated TCP API to work around this; Vector
logging is not required for database/Auth/Storage validation.

Authentication, profile-trigger creation, two-user RLS, published curriculum
reads, private Storage access, and the cleanup worker's Auth, Storage,
concurrency, path-reuse, and expired-lease recovery flows were tested against
the local Supabase APIs. See
[EVIDENCE_CLEANUP_WORKER.md](./EVIDENCE_CLEANUP_WORKER.md) for worker
configuration and operations.

## PostgreSQL compatibility tests

Without a Supabase stack, a fresh isolated PostgreSQL 17 instance can check SQL
syntax and database-level behavior using compatibility schemas for
`auth.users`, `auth.uid()`, `storage.buckets`, `storage.objects`, and
`storage.foldername()`. Such tests are **not** Supabase verification: they do
not prove Auth trigger behavior in the hosted Auth service, Storage API
semantics, Supabase's default ACLs, schema-cache behavior, or migration-runner
transactions.

The migrations require the standard Storage grants and schemas. The first
migration checks for global table default ACLs that could override the
public-schema lock and fails clearly if found. Hosted Supabase deployments still require separate review for target-specific
settings and other permissive RLS policies because policies combine with OR
semantics. No hosted project was contacted during local validation.

## Migration order

1. `20261208155900_public_access_lockdown.sql`
2. `20261208160000_profiles_and_curriculum.sql`
3. `20261208160500_learning_progress_and_evidence.sql`
4. `20261208161000_projects_knowledge_and_preferences.sql`
5. `20261208161500_row_level_security_and_storage.sql`
6. `20261208162000_seed_curriculum.sql`
7. `20261208163000_database_security_hardening.sql`
8. `20261208164500_evidence_cleanup_worker.sql`

See [DATA_MIGRATION.md](./DATA_MIGRATION.md) for seed and migration-history
rules.
