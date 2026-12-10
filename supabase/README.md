# Supabase database migrations

These eight ordered SQL migrations establish a client-access lockdown, the
CYBERTRACK schema, RLS policies, private evidence bucket, initial curriculum,
and database security hardening. The unlinked `config.jsonc` is for the local
Supabase stack only. No hosted project was linked or modified.

Frontend authentication uses only `VITE_SUPABASE_URL` and the local public
anon/publishable key. See [AUTHENTICATION.md](../docs/AUTHENTICATION.md).

Run local development from the repository root with Docker Desktop running:

```powershell
supabase start
supabase migration up
supabase migration list
supabase status
```

`supabase status` includes local credentials; keep its complete output
private. Stop the local stack with `supabase stop`. Do not use `supabase link`,
`supabase db push`, or `--remote` for this workflow. The separate `seed.sql`
hook is disabled in local config because the curriculum is included in the
versioned seed migration.

The curriculum seed migration is generated from the typed source data and
checks for conflicting existing content before inserting:

```powershell
npm run db:generate-curriculum-seed
```

The generator validates all phases, missions, and schedule slots first. It
refuses to overwrite an existing migration file. Identical seed data is
idempotent; a row with the same stable key and different content causes an
error without overwriting existing curriculum. If curriculum changes after
the initial migration is applied, create a new timestamped migration rather
than editing an applied migration.

The migration sequence and security behaviors were validated against a local
Supabase stack on 2026-12-08, including Auth, PostgREST RLS, Storage ownership,
the profile trigger, evidence deletion queuing, and the cleanup worker's
concurrency and lease-recovery behavior. The optional Vector
log-router could not reach Docker Desktop's host Docker API and was restarting;
the database, Auth, Storage, API gateway, PostgREST, Realtime, Studio, and
Analytics services were running. The cleanup worker is implemented for local
use; hosted Supabase behavior and project-specific settings remain
unverified.

Before any hosted rollout, review the target project, back up existing data,
and separately validate migration history and policies. This README is not
authorization to apply migrations remotely.

See [DATABASE_SECURITY.md](../docs/DATABASE_SECURITY.md),
[DATABASE_SCHEMA.md](../docs/DATABASE_SCHEMA.md),
[DATABASE_SETUP.md](../docs/DATABASE_SETUP.md), and
[DATA_MIGRATION.md](../docs/DATA_MIGRATION.md) for the final schema, access
states, local setup, and data-preservation rules.
