# CYBERTRACK data migration and preservation

## Fresh-database migration sequence

The eight ordered files under `supabase/migrations/` build the existing
24-table schema, enable RLS, seed the five learning phases and 100 missions,
then apply security hardening and the evidence cleanup worker schema. The
last two migrations add `evidence_storage_deletion_queue` and
`evidence_storage_deletion_attempts`; they do not remove or rename any
original table or relationship.

The `20261208155900_public_access_lockdown.sql` file intentionally precedes
the original first migration. It removes client table defaults before any
CYBERTRACK table exists. This migration set is designed for a fresh database.
If an environment has already recorded a later migration version, do not
apply the earlier migration out of order or rewrite its migration ledger.
Pause and prepare a reviewed, environment-specific reconciliation that
establishes the same default-ACL guarantees before further schema changes.

Migrations 001–004 create tables with RLS enabled and no
`anon`/`authenticated` table privileges. Migration 005 grants client access
only after RLS is enabled and policies exist. Migration 006 seeds as the
database migration owner. Migration 007 fails before applying its constraints
if existing resource URLs or completed progress violate the new rules.
Migration 008 adds worker-only state and RPCs without rewriting existing
curriculum or deleting queued data.

## Curriculum seed behavior

`scripts/generate-curriculum-seed.mjs` reads the typed curriculum and schedule
source, validates it, and generates the seed migration. It refuses to overwrite
an existing output; curriculum changes after application require a new
timestamped migration.

The generated seed stages all seven source datasets in temporary tables and
checks every stable key against existing rows before inserting any curriculum
rows. A stable-key match with identical source content is skipped. A match
with different content raises SQLSTATE `23514` with the table and key; no
existing row is updated. All conflict checks run before target inserts.
Unrelated unique-key collisions still fail through their database constraint
rather than being silently ignored.

Verified seed content contains:

- 5 phases and 135 phase-content items.
- 7 phase resources.
- 100 missions across 100 schedule slots.
- 2,228 mission-content items, 300 tasks, and 202 mission resources.

The generated SQL row literals were compared to the prior seed before
replacement; their stable IDs, titles, descriptions, tasks, resources, and
schedule dates were unchanged. Seed conflicts are tested both by successful
identical reapplication and by a deliberately modified mission title that
fails with an explicit error and leaves the original row unchanged.

## User data and completion policy

The hardening migration adds `mission_tasks.is_optional NOT NULL DEFAULT
false`. Existing tasks therefore remain mandatory without rewriting their
content. Before installing completion enforcement, the migration checks
existing completed progress. If a completed mission lacks any required
checklist item, it raises an error and leaves the migration unapplied; it does
not mark tasks complete, reset progress, or delete user data.

After the migration, setting a mission to `completed` requires every
non-optional task to have a completed checklist row. Optional tasks do not
block completion. A required checklist item cannot be removed or unchecked
while its mission remains completed. The trigger checks are serialized per
user/mission with transaction-scoped advisory locks.

## Evidence-file deletion

Deleting file evidence through the client must call the owner-checked
`request_mission_evidence_deletion` or
`request_project_evidence_deletion` RPC. Direct table DELETE is revoked. A
trigger inserts the path into the private outbox in the same transaction that
removes metadata. The trusted local worker claims and deletes the object
through the Storage API, marks successful/not-found deletions processed, and
retries transient failures without dropping the queue row. See
[EVIDENCE_CLEANUP_WORKER.md](./EVIDENCE_CLEANUP_WORKER.md) for the operational
contract.

## Migration immutability and hosted safety

Never edit a migration that has been applied to a shared database. The current
repository contains an unlinked local Supabase configuration. The complete
eight-file sequence was applied and verified against a local Supabase stack
on 2026-12-08, including Auth, RLS, Storage access, and migration history. No
hosted database was contacted or changed. Repeat local validation after
migration changes and separately review the target and migration history
before any hosted rollout; never use this guide as authorization to apply
remotely.
