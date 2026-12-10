do $$
begin
  if exists (
    select 1
    from public.phase_resources
    where url !~* '^https?://([a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*|\[[a-f0-9:.]+\])(:[0-9]+)?([/?#]|$)'
  ) then
    raise exception
      'phase_resources contains an invalid HTTP(S) URL; correct it before applying this migration.';
  end if;

  if exists (
    select 1
    from public.mission_resources
    where url !~* '^https?://([a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*|\[[a-f0-9:.]+\])(:[0-9]+)?([/?#]|$)'
  ) then
    raise exception
      'mission_resources contains an invalid HTTP(S) URL; correct it before applying this migration.';
  end if;
end;
$$;

do $$
begin
  if exists (
    select 1
    from public.user_mission_progress as progress
    join public.mission_tasks as task
      on task.mission_id = progress.mission_id
    where progress.status = 'completed'
      and not exists (
        select 1
        from public.mission_checklist_progress as checklist
        where checklist.user_id = progress.user_id
          and checklist.mission_id = progress.mission_id
          and checklist.mission_task_id = task.id
          and checklist.is_completed
      )
  ) then
    raise exception
      'Cannot enable mission completion enforcement: completed missions with incomplete required tasks already exist. Review those progress records before retrying.';
  end if;
end;
$$;

revoke delete on table public.mission_evidence, public.project_evidence
  from authenticated;

drop index public.phase_content_items_phase_idx;
drop index public.mission_content_items_mission_idx;
drop index public.mission_tasks_mission_idx;
drop index public.mission_resources_mission_idx;

alter table public.phase_resources
  drop constraint phase_resources_url_http,
  add constraint phase_resources_url_http
    check (url ~* '^https?://([a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*|\[[a-f0-9:.]+\])(:[0-9]+)?([/?#]|$)');

alter table public.mission_resources
  drop constraint mission_resources_url_http,
  add constraint mission_resources_url_http
    check (url ~* '^https?://([a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*|\[[a-f0-9:.]+\])(:[0-9]+)?([/?#]|$)');

alter table public.mission_tasks
  add column is_optional boolean not null default false;

create or replace function public.enforce_mission_completion_checklist()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  incomplete_task_id text;
begin
  if new.status <> 'completed' then
    return new;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(new.user_id::text || ':' || new.mission_id, 0)
  );

  select task.id
  into incomplete_task_id
  from public.mission_tasks as task
  where task.mission_id = new.mission_id
    and not task.is_optional
    and not exists (
      select 1
      from public.mission_checklist_progress as checklist
      where checklist.user_id = new.user_id
        and checklist.mission_id = new.mission_id
        and checklist.mission_task_id = task.id
        and checklist.is_completed
    )
  order by task.position
  limit 1;

  if found then
    raise exception
      'Mission % cannot be completed: required task % is incomplete.',
      new.mission_id,
      incomplete_task_id
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger user_mission_progress_require_completed_tasks
before insert or update of status, mission_id, user_id
on public.user_mission_progress
for each row
execute function public.enforce_mission_completion_checklist();

create or replace function public.protect_completed_mission_checklist()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  old_lock_key bigint;
  new_lock_key bigint;
  task_is_optional boolean;
  progress_status text;
begin
  if tg_op = 'INSERT' then
    new_lock_key := pg_catalog.hashtextextended(
      new.user_id::text || ':' || new.mission_id,
      0
    );
    perform pg_catalog.pg_advisory_xact_lock(new_lock_key);

    if not new.is_completed then
      select task.is_optional
      into task_is_optional
      from public.mission_tasks as task
      where task.id = new.mission_task_id
        and task.mission_id = new.mission_id;

      if found and not task_is_optional then
        select progress.status
        into progress_status
        from public.user_mission_progress as progress
        where progress.user_id = new.user_id
          and progress.mission_id = new.mission_id;

        if found and progress_status = 'completed' then
          raise exception
            'A required task cannot be added unchecked while mission % is completed.',
            new.mission_id
            using errcode = '23514';
        end if;
      end if;
    end if;

    return new;
  end if;

  old_lock_key := pg_catalog.hashtextextended(
    old.user_id::text || ':' || old.mission_id,
    0
  );

  if tg_op = 'UPDATE' then
    new_lock_key := pg_catalog.hashtextextended(
      new.user_id::text || ':' || new.mission_id,
      0
    );

    if old_lock_key = new_lock_key then
      perform pg_catalog.pg_advisory_xact_lock(old_lock_key);
    elsif old_lock_key < new_lock_key then
      perform pg_catalog.pg_advisory_xact_lock(old_lock_key);
      perform pg_catalog.pg_advisory_xact_lock(new_lock_key);
    else
      perform pg_catalog.pg_advisory_xact_lock(new_lock_key);
      perform pg_catalog.pg_advisory_xact_lock(old_lock_key);
    end if;
  else
    perform pg_catalog.pg_advisory_xact_lock(old_lock_key);
  end if;

  if tg_op = 'DELETE'
    or (
      old.is_completed
      and (
        not new.is_completed
        or old.user_id is distinct from new.user_id
        or old.mission_id is distinct from new.mission_id
        or old.mission_task_id is distinct from new.mission_task_id
      )
    )
  then
    select task.is_optional
    into task_is_optional
    from public.mission_tasks as task
    where task.id = old.mission_task_id
      and task.mission_id = old.mission_id;

    if found and not task_is_optional then
      select progress.status
      into progress_status
      from public.user_mission_progress as progress
      where progress.user_id = old.user_id
        and progress.mission_id = old.mission_id;

      if found and progress_status = 'completed' then
        raise exception
          'A required task cannot be removed or unchecked while mission % is completed.',
          old.mission_id
          using errcode = '23514';
      end if;
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger mission_checklist_progress_protect_completed_mission
before insert or update or delete
on public.mission_checklist_progress
for each row
execute function public.protect_completed_mission_checklist();

create table public.evidence_storage_deletion_queue (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  user_id uuid not null,
  bucket_id text not null default 'cybertrack-evidence',
  storage_path text not null,
  source_table text not null,
  requested_at timestamptz not null default pg_catalog.now(),
  attempt_count integer not null default 0,
  next_attempt_at timestamptz not null default pg_catalog.now(),
  last_error text,
  processed_at timestamptz,
  constraint evidence_storage_deletion_queue_bucket_valid
    check (bucket_id = 'cybertrack-evidence'),
  constraint evidence_storage_deletion_queue_source_valid
    check (source_table in ('mission_evidence', 'project_evidence')),
  constraint evidence_storage_deletion_queue_path_valid
    check (
      (
        source_table = 'mission_evidence'
        and storage_path like user_id::text || '/missions/%'
      )
      or (
        source_table = 'project_evidence'
        and storage_path like user_id::text || '/projects/%'
      )
    ),
  constraint evidence_storage_deletion_queue_attempts_valid
    check (attempt_count >= 0)
);

create unique index evidence_storage_deletion_queue_pending_path_unique
  on public.evidence_storage_deletion_queue (bucket_id, storage_path)
  where processed_at is null;

create index evidence_storage_deletion_queue_pending_idx
  on public.evidence_storage_deletion_queue (next_attempt_at, requested_at)
  where processed_at is null;

alter table public.evidence_storage_deletion_queue
  enable row level security;

revoke all on table public.evidence_storage_deletion_queue
  from public, anon, authenticated, service_role;
grant select, update on table public.evidence_storage_deletion_queue
  to service_role;

drop policy mission_evidence_owner_all on public.mission_evidence;
create policy mission_evidence_select_own
on public.mission_evidence for select to authenticated
using ((select auth.uid()) = user_id);
create policy mission_evidence_insert_own
on public.mission_evidence for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.missions as mission
    where mission.id = mission_evidence.mission_id
  )
);
create policy mission_evidence_update_own
on public.mission_evidence for update to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.missions as mission
    where mission.id = mission_evidence.mission_id
  )
);

drop policy project_evidence_owner_all on public.project_evidence;
create policy project_evidence_select_own
on public.project_evidence for select to authenticated
using ((select auth.uid()) = user_id);
create policy project_evidence_insert_own
on public.project_evidence for insert to authenticated
with check ((select auth.uid()) = user_id);
create policy project_evidence_update_own
on public.project_evidence for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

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
    insert into public.evidence_storage_deletion_queue (
      user_id,
      storage_path,
      source_table
    )
    values (
      requesting_user_id,
      evidence_storage_path,
      'mission_evidence'
    )
    on conflict (bucket_id, storage_path)
      where processed_at is null
      do nothing;
  end if;

  delete from public.mission_evidence as evidence
  where evidence.id = p_evidence_id
    and evidence.user_id = requesting_user_id;
end;
$$;

revoke all on function public.request_mission_evidence_deletion(uuid)
  from public, anon, authenticated;
grant execute on function public.request_mission_evidence_deletion(uuid)
  to authenticated;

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
    insert into public.evidence_storage_deletion_queue (
      user_id,
      storage_path,
      source_table
    )
    values (
      requesting_user_id,
      evidence_storage_path,
      'project_evidence'
    )
    on conflict (bucket_id, storage_path)
      where processed_at is null
      do nothing;
  end if;

  delete from public.project_evidence as evidence
  where evidence.id = p_evidence_id
    and evidence.user_id = requesting_user_id;
end;
$$;

revoke all on function public.request_project_evidence_deletion(uuid)
  from public, anon, authenticated;
grant execute on function public.request_project_evidence_deletion(uuid)
  to authenticated;

revoke all on table
  public.profiles,
  public.learning_phases,
  public.phase_content_items,
  public.phase_resources,
  public.missions,
  public.mission_content_items,
  public.mission_tasks,
  public.mission_resources,
  public.mission_tags,
  public.user_mission_progress,
  public.mission_checklist_progress,
  public.study_sessions,
  public.mission_notes,
  public.mission_evidence,
  public.security_projects,
  public.project_tasks,
  public.project_notes,
  public.project_evidence,
  public.learning_platforms,
  public.external_learning_activities,
  public.knowledge_categories,
  public.knowledge_entries,
  public.documentation_entries,
  public.user_preferences
from public, anon, authenticated;

grant usage on schema public to anon, authenticated, service_role;
revoke create on schema public from public, anon, authenticated;

grant select on table
  public.learning_phases,
  public.phase_content_items,
  public.phase_resources,
  public.missions,
  public.mission_content_items,
  public.mission_tasks,
  public.mission_resources,
  public.mission_tags,
  public.learning_platforms
to anon, authenticated;

grant select, insert, update, delete on table
  public.user_mission_progress,
  public.mission_checklist_progress,
  public.study_sessions,
  public.mission_notes,
  public.security_projects,
  public.project_tasks,
  public.project_notes,
  public.external_learning_activities,
  public.knowledge_categories,
  public.knowledge_entries,
  public.documentation_entries,
  public.user_preferences
to authenticated;

grant select, insert, update on table
  public.profiles,
  public.mission_evidence,
  public.project_evidence
to authenticated;

revoke all on function public.set_updated_at()
  from public, anon, authenticated;
revoke all on function public.validate_mission_schedule()
  from public, anon, authenticated;
revoke all on function public.enforce_mission_completion_checklist()
  from public, anon, authenticated;
revoke all on function public.protect_completed_mission_checklist()
  from public, anon, authenticated;
revoke all on function public.request_mission_evidence_deletion(uuid)
  from public, anon, authenticated;
revoke all on function public.request_project_evidence_deletion(uuid)
  from public, anon, authenticated;

grant execute on function public.request_mission_evidence_deletion(uuid)
  to authenticated;
grant execute on function public.request_project_evidence_deletion(uuid)
  to authenticated;
