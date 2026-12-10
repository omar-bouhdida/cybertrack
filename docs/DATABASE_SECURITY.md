# CYBERTRACK database security

## Trust boundaries

Client requests use Supabase's `anon` or `authenticated` roles. User-owned rows
are scoped by `auth.uid()` RLS policies; curriculum is read-only to clients.
The `service_role` bypasses RLS and must remain in trusted server-side code.
Never put its key in the React application, browser storage, logs, or source
control.

The migrations target a fresh Supabase database and require the standard
`auth` and `storage` schemas, roles, and helper functions. They do not disable
the Data API. PostgreSQL 15 or later is required by the composite
`ON DELETE SET NULL (category_id)` foreign keys.

## Migration access states

Migrations must run in timestamp order under the same database owner/migration
role (the normal Supabase CLI database role is `postgres`).

| Migration | Access state after it completes |
| --- | --- |
| `20261208155900_public_access_lockdown.sql` | Grants schema `USAGE` to client roles, removes client `CREATE` on `public`, rejects global default-table ACLs that could override the lockdown, and revokes `PUBLIC`, `anon`, and `authenticated` table defaults in `public`. No CYBERTRACK tables exist yet. |
| `20261208160000_profiles_and_curriculum.sql` | Creates nine tables and enables RLS before the migration completes. The default ACL lockdown means neither client role has table privileges or can read/write them. |
| `20261208160500_learning_progress_and_evidence.sql` | Creates five more tables, enables RLS, and leaves them inaccessible to clients until grants and policies are installed. |
| `20261208161000_projects_knowledge_and_preferences.sql` | Creates the remaining ten original tables, enables RLS, and leaves client table access revoked. |
| `20261208161500_row_level_security_and_storage.sql` | Enables RLS on the full schema, revokes client table privileges before granting the intended access, then creates policies. Clients can read published curriculum and the shared learning-platform lookup. Authenticated users can access only their own rows. The evidence bucket is private and path-scoped. |
| `20261208162000_seed_curriculum.sql` | Inserts verified curriculum as the migration owner. It changes no client grants or policies. Client access remains as established by migration 4. |
| `20261208163000_database_security_hardening.sql` | Keeps RLS enabled, reapplies least-privilege table grants, removes direct client DELETE on evidence metadata, adds owner-checked deletion RPCs and a private cleanup queue, and adds mission-completion rules. |
| `20261208164500_evidence_cleanup_worker.sql` | Adds durable cleanup states, leases, claim tokens and attempt history; queue/attempt tables remain unavailable to clients, while `service_role` receives SELECT and execute on narrowly scoped worker RPCs. Adds path-reuse guards and queues evidence removed by cascades. |

The early migration changes default privileges for the role executing it. The
migrations must therefore run under the same owner role that creates the
tables. If a target has global default table grants to `PUBLIC`, `anon`, or
`authenticated`, the first migration deliberately stops with an error rather
than claiming that schema-scoped revocation is sufficient.

## RLS rules

- `profiles`: authenticated users may select, insert, and update their own
  profile. Client DELETE is not granted.
- Curriculum (`learning_phases`, `phase_content_items`, `phase_resources`,
  `missions`, `mission_content_items`, `mission_tasks`, `mission_resources`,
  `mission_tags`): `anon` and `authenticated` may SELECT published records
  only. Child-row policies require the parent phase and/or mission to be
  published. Clients cannot insert, update, or delete curriculum.
- `learning_platforms`: SELECT only for `anon` and `authenticated`.
- User progress, notes, sessions, projects, project children, external
  learning, knowledge, and preferences: authenticated users may operate on
  rows whose `user_id` equals `auth.uid()`. Composite foreign keys also bind
  project and category children to a parent owned by that same user.
- Evidence metadata: authenticated users may SELECT, INSERT, and UPDATE only
  their own records. DELETE is available through the two owner-checked RPCs
  below, not through direct table privileges.
- `evidence_storage_deletion_queue`: RLS is enabled with no client policies.
- `evidence_storage_deletion_attempts`: RLS is enabled with no client
  policies. `service_role` has SELECT on both tables, but no direct queue
  UPDATE or INSERT. It can execute only the claim, complete, fail, and manual
  retry RPCs.

PostgreSQL permissive policies combine with OR semantics. Review existing
policies before applying to any database that is not fresh; an unrelated broad
policy could weaken these rules. The Storage object policies similarly rely
on the fresh project's lack of another permissive policy for this bucket.

## Storage ownership and deletion

The `cybertrack-evidence` bucket is private. Storage object policies authorize
authenticated SELECT/INSERT/UPDATE/DELETE only when `bucket_id` is
`cybertrack-evidence` and the first path segment equals `auth.uid()`.

PostgreSQL cannot atomically delete a Supabase Storage object. The
`request_mission_evidence_deletion(p_evidence_id)` and
`request_project_evidence_deletion(p_evidence_id)` functions:

1. Require an authenticated user and look up the evidence row using both its
   ID and `user_id = auth.uid()`.
2. In one database transaction, delete the evidence metadata. A `BEFORE
   DELETE` trigger queues its path (if it is a file); the same trigger covers
   cascaded metadata deletion. Link-only evidence has no Storage path and
   needs no queue row.
3. Return without calling Storage or making an external network request.

A trusted Node.js worker claims due rows through service-only RPCs, deletes
objects through the Storage API outside the database transaction, and marks
the row complete only after success or confirmed HTTP 404. Claims use
`FOR UPDATE SKIP LOCKED`, unique claim tokens, and expiring leases. Transient
network/408/425/429/5xx errors receive bounded exponential backoff; other
client errors are terminal. Failed rows and per-attempt history are retained
for manual retry. A delete followed by database failure is recovered after
lease expiry because another attempt safely repeats the Storage delete.

The claim RPC excludes paths still referenced by either evidence table.
Advisory path locks serialize deletion requests with evidence inserts, and
triggers prevent path reuse while a job is pending, processing, or failed.
The queue intentionally has no Auth-user foreign key so pending cleanup
survives account removal. Account deletion should still reconcile the user's
entire Storage prefix, including objects without metadata. See
[EVIDENCE_CLEANUP_WORKER.md](./EVIDENCE_CLEANUP_WORKER.md) for configuration,
operations, queue inspection, and retry procedures.

## Functions and grants

Security-sensitive functions use an empty `search_path` and schema-qualified
objects. `create_profile_for_new_user()` is the only `SECURITY DEFINER`
function in the original migrations; it inserts only the new user's profile
and its execute privilege is revoked from client roles. The evidence deletion
RPCs are also `SECURITY DEFINER`; each verifies `auth.uid()` and the specific
row owner before changing data. Execute is granted only to `authenticated`.
Worker RPCs are `SECURITY DEFINER`, use an empty search path, and are
executable only by `service_role`.

Trigger functions (`set_updated_at`, mission schedule validation, mission
completion/checklist enforcement, and evidence path/queue handling) are not
intended as RPCs; execute is revoked from `PUBLIC`, `anon`, and
`authenticated` after trigger creation. Triggers continue to run as part of
permitted table operations.

Client roles have `USAGE`, not `CREATE`, on `public`. The public curriculum
grant is SELECT-only. These grants, the private bucket, its Storage policies,
the Auth profile trigger, and two-user ownership isolation were checked
against the local Supabase stack on 2026-12-08. Hosted projects still require
separate validation of their Storage grants, existing permissive policies,
Auth configuration, and other project-specific settings before deployment.
