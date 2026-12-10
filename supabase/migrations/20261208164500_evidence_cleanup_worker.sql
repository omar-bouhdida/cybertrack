alter table public.evidence_storage_deletion_queue
  add column status text not null default 'pending',
  add column claim_token uuid,
  add column claimed_at timestamptz,
  add column failed_at timestamptz,
  add column retry_generation integer not null default 0,
  add column cycle_attempt_count integer not null default 0;

update public.evidence_storage_deletion_queue
set status = 'completed'
where processed_at is not null;

alter table public.evidence_storage_deletion_queue
  add constraint evidence_storage_deletion_queue_status_valid
    check (status in ('pending', 'processing', 'completed', 'failed')),
  add constraint evidence_storage_deletion_queue_state_consistent
    check (
      (
        status = 'pending'
        and claim_token is null
        and claimed_at is null
        and processed_at is null
        and failed_at is null
      )
      or (
        status = 'processing'
        and claim_token is not null
        and claimed_at is not null
        and processed_at is null
        and failed_at is null
      )
      or (
        status = 'completed'
        and claim_token is null
        and claimed_at is null
        and processed_at is not null
        and failed_at is null
      )
      or (
        status = 'failed'
        and claim_token is null
        and claimed_at is null
        and processed_at is null
        and failed_at is not null
      )
    ),
  add constraint evidence_storage_deletion_queue_retry_counts_valid
    check (retry_generation >= 0 and cycle_attempt_count >= 0);

drop index public.evidence_storage_deletion_queue_pending_idx;
create index evidence_storage_deletion_queue_claim_idx
  on public.evidence_storage_deletion_queue (next_attempt_at, requested_at)
  where status in ('pending', 'processing');

create table public.evidence_storage_deletion_attempts (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  job_id uuid not null
    references public.evidence_storage_deletion_queue (id) on delete restrict,
  attempt_count integer not null,
  retry_generation integer not null,
  claim_token uuid not null unique,
  started_at timestamptz not null default pg_catalog.now(),
  finished_at timestamptz,
  outcome text not null default 'processing',
  error_code text,
  error_message text,
  constraint evidence_storage_deletion_attempts_count_valid
    check (attempt_count > 0 and retry_generation >= 0),
  constraint evidence_storage_deletion_attempts_outcome_valid
    check (
      outcome in (
        'processing',
        'succeeded',
        'retry_scheduled',
        'failed',
        'lease_expired',
        'manual_retry'
      )
    ),
  constraint evidence_storage_deletion_attempts_state_consistent
    check (
      (outcome = 'processing' and finished_at is null)
      or (outcome <> 'processing' and finished_at is not null)
    )
);

create index evidence_storage_deletion_attempts_job_history_idx
  on public.evidence_storage_deletion_attempts (job_id, started_at desc);

alter table public.evidence_storage_deletion_attempts
  enable row level security;

revoke all on table public.evidence_storage_deletion_queue
  from public, anon, authenticated, service_role;
revoke all on table public.evidence_storage_deletion_attempts
  from public, anon, authenticated, service_role;
grant select on table
  public.evidence_storage_deletion_queue,
  public.evidence_storage_deletion_attempts
to service_role;

create or replace function public.guard_evidence_storage_path()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
    and old.storage_path is not distinct from new.storage_path
  then
    return new;
  end if;

  if new.storage_path is null then
    return new;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'cybertrack-evidence:' || new.storage_path,
      0
    )
  );

  if exists (
    select 1
    from public.evidence_storage_deletion_queue as job
    where job.bucket_id = 'cybertrack-evidence'
      and job.storage_path = new.storage_path
      and job.processed_at is null
  ) then
    raise exception
      'Evidence storage path is already queued for deletion.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger mission_evidence_guard_storage_path
before insert or update of storage_path
on public.mission_evidence
for each row
execute function public.guard_evidence_storage_path();

create trigger project_evidence_guard_storage_path
before insert or update of storage_path
on public.project_evidence
for each row
execute function public.guard_evidence_storage_path();

create or replace function public.enqueue_evidence_storage_deletion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.storage_path is not null then
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(
        'cybertrack-evidence:' || old.storage_path,
        0
      )
    );

    insert into public.evidence_storage_deletion_queue (
      user_id,
      bucket_id,
      storage_path,
      source_table
    )
    values (
      old.user_id,
      'cybertrack-evidence',
      old.storage_path,
      tg_table_name
    )
    on conflict (bucket_id, storage_path)
      where processed_at is null
      do nothing;
  end if;

  return old;
end;
$$;

create trigger mission_evidence_enqueue_storage_deletion
before delete on public.mission_evidence
for each row
execute function public.enqueue_evidence_storage_deletion();

create trigger project_evidence_enqueue_storage_deletion
before delete on public.project_evidence
for each row
execute function public.enqueue_evidence_storage_deletion();

create or replace function public.request_mission_evidence_deletion(
  p_evidence_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  requesting_user_id uuid := auth.uid();
  evidence_storage_path text;
begin
  if requesting_user_id is null then
    raise exception 'Authentication is required to delete evidence.'
      using errcode = '42501';
  end if;

  select evidence.storage_path
  into evidence_storage_path
  from public.mission_evidence as evidence
  where evidence.id = p_evidence_id
    and evidence.user_id = requesting_user_id
  for update;

  if not found then
    raise exception 'Evidence was not found or is not owned by the current user.'
      using errcode = '42501';
  end if;

  if evidence_storage_path is not null then
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(
        'cybertrack-evidence:' || evidence_storage_path,
        0
      )
    );
  end if;

  delete from public.mission_evidence as evidence
  where evidence.id = p_evidence_id
    and evidence.user_id = requesting_user_id;
end;
$$;

create or replace function public.request_project_evidence_deletion(
  p_evidence_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  requesting_user_id uuid := auth.uid();
  evidence_storage_path text;
begin
  if requesting_user_id is null then
    raise exception 'Authentication is required to delete evidence.'
      using errcode = '42501';
  end if;

  select evidence.storage_path
  into evidence_storage_path
  from public.project_evidence as evidence
  where evidence.id = p_evidence_id
    and evidence.user_id = requesting_user_id
  for update;

  if not found then
    raise exception 'Evidence was not found or is not owned by the current user.'
      using errcode = '42501';
  end if;

  if evidence_storage_path is not null then
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(
        'cybertrack-evidence:' || evidence_storage_path,
        0
      )
    );
  end if;

  delete from public.project_evidence as evidence
  where evidence.id = p_evidence_id
    and evidence.user_id = requesting_user_id;
end;
$$;

create or replace function public.claim_evidence_storage_deletion_jobs(
  p_batch_size integer,
  p_lease_seconds integer,
  p_max_attempts integer
)
returns table (
  job_id uuid,
  user_id uuid,
  bucket_id text,
  storage_path text,
  attempt_id uuid,
  claim_token uuid,
  attempt_count integer,
  retry_generation integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate record;
  new_claim_token uuid;
  new_attempt_id uuid;
  claimed_attempt_count integer;
  claimed_generation integer;
begin
  if p_batch_size not between 1 and 100
    or p_lease_seconds not between 15 and 3600
    or p_max_attempts not between 1 and 100
  then
    raise exception 'Invalid evidence cleanup worker limits.'
      using errcode = '22023';
  end if;

  update public.evidence_storage_deletion_attempts as attempt
  set outcome = 'lease_expired',
      finished_at = pg_catalog.now(),
      error_code = 'lease_expired',
      error_message = 'Worker lease expired before the attempt was finalized.'
  from public.evidence_storage_deletion_queue as job
  where job.status = 'processing'
    and job.claimed_at <= pg_catalog.now()
      - pg_catalog.make_interval(secs => p_lease_seconds)
    and attempt.job_id = job.id
    and attempt.claim_token = job.claim_token
    and attempt.outcome = 'processing';

  update public.evidence_storage_deletion_queue as job
  set status = case
        when job.cycle_attempt_count >= p_max_attempts then 'failed'
        else 'pending'
      end,
      failed_at = case
        when job.cycle_attempt_count >= p_max_attempts then pg_catalog.now()
        else null
      end,
      last_error = case
        when job.cycle_attempt_count >= p_max_attempts
          then 'Worker lease expired after the maximum number of attempts.'
        else 'Worker lease expired; the job is eligible for retry.'
      end,
      next_attempt_at = pg_catalog.now(),
      claim_token = null,
      claimed_at = null
  where job.status = 'processing'
    and job.claimed_at <= pg_catalog.now()
      - pg_catalog.make_interval(secs => p_lease_seconds);

  update public.evidence_storage_deletion_queue as job
  set status = 'failed',
      failed_at = pg_catalog.now(),
      last_error = 'The configured maximum attempts is below this job''s attempts.'
  where job.status = 'pending'
    and job.cycle_attempt_count >= p_max_attempts;

  for candidate in
    select job.id
    from public.evidence_storage_deletion_queue as job
    where job.status = 'pending'
      and job.next_attempt_at <= pg_catalog.now()
      and job.cycle_attempt_count < p_max_attempts
      and not exists (
        select 1
        from public.mission_evidence as evidence
        where evidence.storage_path = job.storage_path
      )
      and not exists (
        select 1
        from public.project_evidence as evidence
        where evidence.storage_path = job.storage_path
      )
    order by job.next_attempt_at, job.requested_at
    for update skip locked
    limit p_batch_size
  loop
    new_claim_token := pg_catalog.gen_random_uuid();
    new_attempt_id := pg_catalog.gen_random_uuid();

    update public.evidence_storage_deletion_queue as job
    set status = 'processing',
        claim_token = new_claim_token,
        claimed_at = pg_catalog.now(),
        failed_at = null,
        attempt_count = job.attempt_count + 1,
        cycle_attempt_count = job.cycle_attempt_count + 1
    where job.id = candidate.id
    returning job.attempt_count, job.retry_generation
    into claimed_attempt_count, claimed_generation;

    insert into public.evidence_storage_deletion_attempts (
      id,
      job_id,
      attempt_count,
      retry_generation,
      claim_token
    )
    values (
      new_attempt_id,
      candidate.id,
      claimed_attempt_count,
      claimed_generation,
      new_claim_token
    );

    return query
    select
      job.id,
      job.user_id,
      job.bucket_id,
      job.storage_path,
      new_attempt_id,
      new_claim_token,
      job.attempt_count,
      job.retry_generation
    from public.evidence_storage_deletion_queue as job
    where job.id = candidate.id;
  end loop;
end;
$$;

create or replace function public.complete_evidence_storage_deletion_job(
  p_job_id uuid,
  p_claim_token uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.evidence_storage_deletion_attempts as attempt
  set outcome = 'succeeded',
      finished_at = pg_catalog.now(),
      error_code = null,
      error_message = null
  where attempt.job_id = p_job_id
    and attempt.claim_token = p_claim_token
    and attempt.outcome = 'processing';

  if not found then
    raise exception 'Evidence deletion attempt is not active.'
      using errcode = '40001';
  end if;

  update public.evidence_storage_deletion_queue as job
  set status = 'completed',
      processed_at = pg_catalog.now(),
      failed_at = null,
      claim_token = null,
      claimed_at = null,
      last_error = null
  where job.id = p_job_id
    and job.status = 'processing'
    and job.claim_token = p_claim_token;

  if not found then
    raise exception 'Evidence deletion job claim is no longer active.'
      using errcode = '40001';
  end if;
end;
$$;

create or replace function public.fail_evidence_storage_deletion_job(
  p_job_id uuid,
  p_claim_token uuid,
  p_error_code text,
  p_error_message text,
  p_retryable boolean,
  p_max_attempts integer,
  p_base_delay_seconds integer,
  p_max_delay_seconds integer
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_attempt_count integer;
  retry_delay_seconds integer;
  resulting_status text;
  bounded_message text := pg_catalog.left(
    pg_catalog.coalesce(
      pg_catalog.nullif(pg_catalog.btrim(p_error_message), ''),
      'Evidence deletion failed without a diagnostic message.'
    ),
    1000
  );
begin
  if p_max_attempts not between 1 and 100
    or p_base_delay_seconds not between 1 and 3600
    or p_max_delay_seconds not between p_base_delay_seconds and 86400
  then
    raise exception 'Invalid evidence cleanup retry limits.'
      using errcode = '22023';
  end if;

  select job.cycle_attempt_count
  into current_attempt_count
  from public.evidence_storage_deletion_queue as job
  where job.id = p_job_id
    and job.status = 'processing'
    and job.claim_token = p_claim_token
  for update;

  if not found then
    raise exception 'Evidence deletion job claim is no longer active.'
      using errcode = '40001';
  end if;

  if p_retryable and current_attempt_count < p_max_attempts then
    retry_delay_seconds := least(
      p_max_delay_seconds,
      p_base_delay_seconds::numeric
        * pg_catalog.power(2::numeric, least(current_attempt_count - 1, 30))
    )::integer;
    resulting_status := 'pending';
  else
    retry_delay_seconds := 0;
    resulting_status := 'failed';
  end if;

  update public.evidence_storage_deletion_attempts as attempt
  set outcome = case
        when resulting_status = 'pending' then 'retry_scheduled'
        else 'failed'
      end,
      finished_at = pg_catalog.now(),
      error_code = pg_catalog.left(
        pg_catalog.coalesce(p_error_code, 'worker_error'),
        100
      ),
      error_message = bounded_message
  where attempt.job_id = p_job_id
    and attempt.claim_token = p_claim_token
    and attempt.outcome = 'processing';

  if not found then
    raise exception 'Evidence deletion attempt is not active.'
      using errcode = '40001';
  end if;

  update public.evidence_storage_deletion_queue as job
  set status = resulting_status,
      next_attempt_at = pg_catalog.now()
        + pg_catalog.make_interval(secs => retry_delay_seconds),
      failed_at = case
        when resulting_status = 'failed' then pg_catalog.now()
        else null
      end,
      claim_token = null,
      claimed_at = null,
      last_error = bounded_message
  where job.id = p_job_id
    and job.status = 'processing'
    and job.claim_token = p_claim_token;

  if not found then
    raise exception 'Evidence deletion job claim is no longer active.'
      using errcode = '40001';
  end if;

  return resulting_status;
end;
$$;

create or replace function public.retry_evidence_storage_deletion_job(
  p_job_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_generation integer;
begin
  update public.evidence_storage_deletion_queue as job
  set status = 'pending',
      next_attempt_at = pg_catalog.now(),
      failed_at = null,
      claim_token = null,
      claimed_at = null,
      cycle_attempt_count = 0,
      retry_generation = job.retry_generation + 1,
      last_error = null
  where job.id = p_job_id
    and job.status = 'failed'
  returning job.retry_generation - 1 into current_generation;

  if not found then
    raise exception 'Only a failed evidence deletion job can be retried.'
      using errcode = '22023';
  end if;

  insert into public.evidence_storage_deletion_attempts (
    job_id,
    attempt_count,
    retry_generation,
    claim_token,
    finished_at,
    outcome,
    error_message
  )
  select
    job.id,
    job.attempt_count,
    current_generation,
    pg_catalog.gen_random_uuid(),
    pg_catalog.now(),
    'manual_retry',
    'A trusted operator requested a manual retry.'
  from public.evidence_storage_deletion_queue as job
  where job.id = p_job_id;
end;
$$;

revoke all on function public.guard_evidence_storage_path()
  from public, anon, authenticated;
revoke all on function public.enqueue_evidence_storage_deletion()
  from public, anon, authenticated;
revoke all on function public.claim_evidence_storage_deletion_jobs(integer, integer, integer)
  from public, anon, authenticated, service_role;
revoke all on function public.complete_evidence_storage_deletion_job(uuid, uuid)
  from public, anon, authenticated, service_role;
revoke all on function public.fail_evidence_storage_deletion_job(uuid, uuid, text, text, boolean, integer, integer, integer)
  from public, anon, authenticated, service_role;
revoke all on function public.retry_evidence_storage_deletion_job(uuid)
  from public, anon, authenticated, service_role;
revoke all on function public.request_mission_evidence_deletion(uuid)
  from public, anon, authenticated;
revoke all on function public.request_project_evidence_deletion(uuid)
  from public, anon, authenticated;

grant execute on function public.request_mission_evidence_deletion(uuid)
  to authenticated;
grant execute on function public.request_project_evidence_deletion(uuid)
  to authenticated;
grant execute on function public.claim_evidence_storage_deletion_jobs(integer, integer, integer),
  public.complete_evidence_storage_deletion_job(uuid, uuid),
  public.fail_evidence_storage_deletion_job(uuid, uuid, text, text, boolean, integer, integer, integer),
  public.retry_evidence_storage_deletion_job(uuid)
to service_role;
