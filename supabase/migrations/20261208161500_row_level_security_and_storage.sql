alter table public.profiles enable row level security;
alter table public.learning_phases enable row level security;
alter table public.phase_content_items enable row level security;
alter table public.phase_resources enable row level security;
alter table public.missions enable row level security;
alter table public.mission_content_items enable row level security;
alter table public.mission_tasks enable row level security;
alter table public.mission_resources enable row level security;
alter table public.mission_tags enable row level security;
alter table public.user_mission_progress enable row level security;
alter table public.mission_checklist_progress enable row level security;
alter table public.study_sessions enable row level security;
alter table public.mission_notes enable row level security;
alter table public.mission_evidence enable row level security;
alter table public.security_projects enable row level security;
alter table public.project_tasks enable row level security;
alter table public.project_notes enable row level security;
alter table public.project_evidence enable row level security;
alter table public.learning_platforms enable row level security;
alter table public.external_learning_activities enable row level security;
alter table public.knowledge_categories enable row level security;
alter table public.knowledge_entries enable row level security;
alter table public.documentation_entries enable row level security;
alter table public.user_preferences enable row level security;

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

revoke all on table
  public.learning_phases,
  public.phase_content_items,
  public.phase_resources,
  public.missions,
  public.mission_content_items,
  public.mission_tasks,
  public.mission_resources,
  public.mission_tags,
  public.learning_platforms
from anon, authenticated;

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
  public.profiles,
  public.user_mission_progress,
  public.mission_checklist_progress,
  public.study_sessions,
  public.mission_notes,
  public.mission_evidence,
  public.security_projects,
  public.project_tasks,
  public.project_notes,
  public.project_evidence,
  public.external_learning_activities,
  public.knowledge_categories,
  public.knowledge_entries,
  public.documentation_entries,
  public.user_preferences
to authenticated;

create policy profiles_select_own
on public.profiles for select to authenticated
using ((select auth.uid()) = id);

create policy profiles_insert_own
on public.profiles for insert to authenticated
with check ((select auth.uid()) = id);

create policy profiles_update_own
on public.profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy learning_phases_read_published
on public.learning_phases for select to anon, authenticated
using (publication_state = 'published');

create policy phase_content_items_read_published
on public.phase_content_items for select to anon, authenticated
using (
  exists (
    select 1
    from public.learning_phases as phase
    where phase.id = phase_content_items.phase_id
      and phase.publication_state = 'published'
  )
);

create policy phase_resources_read_published
on public.phase_resources for select to anon, authenticated
using (
  exists (
    select 1
    from public.learning_phases as phase
    where phase.id = phase_resources.phase_id
      and phase.publication_state = 'published'
  )
);

create policy missions_read_published
on public.missions for select to anon, authenticated
using (
  publication_state = 'published'
  and exists (
    select 1
    from public.learning_phases as phase
    where phase.id = missions.phase_id
      and phase.publication_state = 'published'
  )
);

create policy mission_content_items_read_published
on public.mission_content_items for select to anon, authenticated
using (
  exists (
    select 1
    from public.missions as mission
    join public.learning_phases as phase on phase.id = mission.phase_id
    where mission.id = mission_content_items.mission_id
      and mission.publication_state = 'published'
      and phase.publication_state = 'published'
  )
);

create policy mission_tasks_read_published
on public.mission_tasks for select to anon, authenticated
using (
  exists (
    select 1
    from public.missions as mission
    join public.learning_phases as phase on phase.id = mission.phase_id
    where mission.id = mission_tasks.mission_id
      and mission.publication_state = 'published'
      and phase.publication_state = 'published'
  )
);

create policy mission_resources_read_published
on public.mission_resources for select to anon, authenticated
using (
  exists (
    select 1
    from public.missions as mission
    join public.learning_phases as phase on phase.id = mission.phase_id
    where mission.id = mission_resources.mission_id
      and mission.publication_state = 'published'
      and phase.publication_state = 'published'
  )
);

create policy mission_tags_read_published
on public.mission_tags for select to anon, authenticated
using (
  exists (
    select 1
    from public.missions as mission
    join public.learning_phases as phase on phase.id = mission.phase_id
    where mission.id = mission_tags.mission_id
      and mission.publication_state = 'published'
      and phase.publication_state = 'published'
  )
);

create policy user_mission_progress_owner_all
on public.user_mission_progress for all to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.missions as mission
    where mission.id = user_mission_progress.mission_id
  )
);

create policy mission_checklist_progress_owner_all
on public.mission_checklist_progress for all to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.mission_tasks as task
    where task.id = mission_checklist_progress.mission_task_id
      and task.mission_id = mission_checklist_progress.mission_id
  )
);

create policy study_sessions_owner_all
on public.study_sessions for all to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and (
    mission_id is null
    or exists (
      select 1 from public.missions as mission
      where mission.id = study_sessions.mission_id
    )
  )
);

create policy mission_notes_owner_all
on public.mission_notes for all to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.missions as mission
    where mission.id = mission_notes.mission_id
  )
);

create policy mission_evidence_owner_all
on public.mission_evidence for all to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.missions as mission
    where mission.id = mission_evidence.mission_id
  )
);

create policy security_projects_owner_all
on public.security_projects for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy project_tasks_owner_all
on public.project_tasks for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy project_notes_owner_all
on public.project_notes for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy project_evidence_owner_all
on public.project_evidence for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy learning_platforms_read_all
on public.learning_platforms for select to anon, authenticated
using (true);

create policy external_learning_activities_owner_all
on public.external_learning_activities for all to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and (
    mission_id is null
    or exists (
      select 1 from public.missions as mission
      where mission.id = external_learning_activities.mission_id
    )
  )
);

create policy knowledge_categories_owner_all
on public.knowledge_categories for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy knowledge_entries_owner_all
on public.knowledge_entries for all to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and (
    related_mission_id is null
    or exists (
      select 1 from public.missions as mission
      where mission.id = knowledge_entries.related_mission_id
    )
  )
);

create policy documentation_entries_owner_all
on public.documentation_entries for all to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and (
    related_mission_id is null
    or exists (
      select 1 from public.missions as mission
      where mission.id = documentation_entries.related_mission_id
    )
  )
);

create policy user_preferences_owner_all
on public.user_preferences for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'cybertrack-evidence',
  'cybertrack-evidence',
  false,
  26214400,
  array[
    'application/pdf',
    'application/json',
    'application/zip',
    'image/jpeg',
    'image/png',
    'text/csv',
    'text/markdown',
    'text/plain',
    'application/vnd.tcpdump.pcap',
    'application/x-pcapng'
  ]::text[]
)
on conflict (id) do nothing;

do $$
declare
  evidence_bucket record;
begin
  select bucket.public, bucket.file_size_limit, bucket.allowed_mime_types
  into evidence_bucket
  from storage.buckets as bucket
  where bucket.id = 'cybertrack-evidence';

  if not found then
    raise exception 'Could not create the private CYBERTRACK evidence bucket.';
  end if;

  if evidence_bucket.public is distinct from false
    or evidence_bucket.file_size_limit is distinct from 26214400
    or evidence_bucket.allowed_mime_types is distinct from array[
      'application/pdf',
      'application/json',
      'application/zip',
      'image/jpeg',
      'image/png',
      'text/csv',
      'text/markdown',
      'text/plain',
      'application/vnd.tcpdump.pcap',
      'application/x-pcapng'
    ]::text[]
  then
    raise exception
      'Existing cybertrack-evidence bucket settings differ; reconcile them manually before applying this migration.';
  end if;
end;
$$;

create policy cybertrack_evidence_select_own
on storage.objects for select to authenticated
using (
  bucket_id = 'cybertrack-evidence'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy cybertrack_evidence_insert_own
on storage.objects for insert to authenticated
with check (
  bucket_id = 'cybertrack-evidence'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy cybertrack_evidence_update_own
on storage.objects for update to authenticated
using (
  bucket_id = 'cybertrack-evidence'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
)
with check (
  bucket_id = 'cybertrack-evidence'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy cybertrack_evidence_delete_own
on storage.objects for delete to authenticated
using (
  bucket_id = 'cybertrack-evidence'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
