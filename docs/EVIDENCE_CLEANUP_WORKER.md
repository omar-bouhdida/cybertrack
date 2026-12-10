# Evidence Storage cleanup worker

## Architecture and execution

Evidence metadata deletion and Storage deletion are separate systems and
cannot share a PostgreSQL transaction. The database deletion RPCs remove
metadata while a `BEFORE DELETE` trigger writes the object path to
`evidence_storage_deletion_queue` in the same transaction. The trigger also
covers evidence rows removed by project or Auth-user cascades. Link-only
evidence has no Storage path and is not queued.

The trusted Node.js worker polls the local Supabase PostgREST RPC using a
service-role JWT. The claim RPC uses `FOR UPDATE SKIP LOCKED`, a per-claim
token, and an expiring lease. It excludes paths still referenced by evidence
metadata. Database triggers prevent a new evidence row from reusing a path
while its deletion job is pending, processing, or failed. The worker validates
the fixed bucket and user-owned path shape again before asking the Storage API
to delete the object.

A Storage success or HTTP 404 is finalized through a second RPC. Network
errors, HTTP 408/425/429, and server errors are retried with bounded
exponential backoff. Other HTTP client errors are recorded as terminal
failures. The attempt-history table records each claim, result, expired lease,
and manual retry. A database failure after Storage deletion leaves the claim
unfinished; after lease expiry, retrying the delete is safe and idempotent.
Concurrent workers cannot claim the same active row. If a worker stops during
a request, the lease allows another run to recover the job.

The continuous worker emits a structured `evidence_worker_heartbeat` event
after each successful poll, including empty polls. Poll failures emit a
`degraded` event and keep the service alive for the next poll; one-shot mode
returns a failing exit status. On shutdown, an active batch is awaited before
the process exits, and no new batch is claimed.

The worker is deliberately restricted to `http://localhost` or
`http://127.0.0.1`. It does not accept a hosted Supabase URL, and this
implementation has not been deployed to or tested against a hosted project.

## Local configuration

Prerequisites: Docker Desktop, Node.js 22 or later, dependencies installed,
and the local Supabase stack. Copy the safe template and place only local
values in the ignored `.env.local`:

```powershell
Copy-Item .env.example .env.local
supabase start --workdir C:\cybertrack
supabase status --workdir C:\cybertrack
```

Set `SUPABASE_URL` to the local API URL, `SUPABASE_ANON_KEY` to the local
anon key (used only by the integration test), and
`SUPABASE_SERVICE_ROLE_KEY` to the local service-role key. Do not paste the
service-role key into source, browser configuration, logs, or chat. The
worker validates that the URL is loopback-only and that the JWT role is
`service_role`.

| Variable | Default | Bounds |
| --- | --- | --- |
| `EVIDENCE_WORKER_BATCH_SIZE` | `10` | 1–100 |
| `EVIDENCE_WORKER_MAX_ATTEMPTS` | `8` | 1–100 attempts per retry generation |
| `EVIDENCE_WORKER_LEASE_SECONDS` | `120` | 15–3600 |
| `EVIDENCE_WORKER_BASE_DELAY_SECONDS` | `5` | 1–3600 |
| `EVIDENCE_WORKER_MAX_DELAY_SECONDS` | `3600` | base delay–86400 |
| `EVIDENCE_WORKER_POLL_INTERVAL_MS` | `30000` | 250–600000 |
| `EVIDENCE_WORKER_REQUEST_TIMEOUT_MS` | `20000` | 1000–60000 and shorter than the lease |

Build and run continuously, or run one batch:

```powershell
npm run worker:build
npm run worker:evidence-cleanup
npm run worker:evidence-cleanup:once
```

The npm commands load `.env.local`; the file is ignored by Git. The process
handles `Ctrl+C`/`SIGTERM` by finishing active work and exiting without
claiming another batch. Logs are structured JSON and include job identifiers
and error codes, but not object paths or credentials.

## Local integration test

The integration test creates a disposable Auth account, a random Storage
object, and matching evidence metadata; it rejects path reuse, exercises two
concurrent workers, and checks expired-lease recovery. It first requires the
cleanup queue to be empty, preventing tests from processing unrelated files.
The test refuses non-local URLs and removes its disposable account and
objects.

```powershell
npm run test:worker:local
```

The test reads local values from `.env.local`. Do not use hosted credentials.
Unit tests use mocked Supabase requests and run with `npm test`.

## Queue inspection and manual retry

Inspect pending, processing, and failed jobs as a trusted local database
operator:

```powershell
supabase db query --workdir C:\cybertrack --read-only "select id, user_id, bucket_id, storage_path, source_table, status, attempt_count, cycle_attempt_count, retry_generation, next_attempt_at, claimed_at, failed_at, last_error from public.evidence_storage_deletion_queue where status <> 'completed' order by requested_at"
```

Inspect attempt outcomes:

```powershell
supabase db query --workdir C:\cybertrack --read-only "select job_id, attempt_count, retry_generation, started_at, finished_at, outcome, error_code, error_message from public.evidence_storage_deletion_attempts order by started_at desc"
```

Before retrying, verify the object path has no evidence reference and that the
cause is understood. Retry one terminal job through the service-only database
function; attempt history is retained and a new retry generation begins:

```powershell
supabase db query --workdir C:\cybertrack "select public.retry_evidence_storage_deletion_job('00000000-0000-4000-8000-000000000000'::uuid)"
```

Replace the example UUID with the inspected job ID. Never delete queue rows
or mark jobs completed manually to hide a failure. A referenced object is
not claimed; it remains pending until no evidence row refers to it. Failed
jobs remain in the queue and block path reuse until safely retried.

## Security and operations

- The service-role key exists only in this trusted Node process.
- Claim, completion, failure, and manual-retry RPCs are executable only by
  `service_role`; clients have no privileges or RLS policies on the queue or
  attempt table.
- The worker accepts only the `cybertrack-evidence` bucket and an exact
  user-owned evidence path shape. It never accepts a path from a client.
- PostgreSQL reference checks and path locks/guards protect against deleting
  an object that is still referenced or allowing it to be reused before
  cleanup completes.
- Failed jobs and per-attempt diagnostics are retained for operator review.
  Logs and database diagnostics are bounded; credentials and object paths
  are not logged.
- No broker or paid infrastructure is required; run the process under a
  trusted local supervisor when continuous processing is needed.
- Auth account deletion queues metadata-backed files, but unreferenced
  Storage objects that never had metadata still require separate account
  prefix reconciliation before deleting that Auth account.
- The local integration test verifies the current Storage API delete behavior.
  Hosted Storage policies, service-role settings, and deployment supervision
  require separate review before any hosted rollout.
