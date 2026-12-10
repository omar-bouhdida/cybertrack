create table public.user_mission_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mission_id text not null references public.missions (id) on delete cascade,
  status text not null default 'not_started',
  started_at timestamptz,
  completed_at timestamptz,
  personal_rating smallint,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint user_mission_progress_status_valid check (
    status in ('not_started', 'in_progress', 'completed', 'skipped', 'needs_review')
  ),
  constraint user_mission_progress_rating_valid check (
    personal_rating is null or personal_rating between 1 and 5
  ),
  constraint user_mission_progress_started_when_active check (
    status <> 'in_progress' or started_at is not null
  ),
  constraint user_mission_progress_completed_at_consistent check (
    (status = 'completed' and completed_at is not null)
    or (status <> 'completed' and completed_at is null)
  ),
  constraint user_mission_progress_time_order check (
    started_at is null or completed_at is null or completed_at >= started_at
  ),
  constraint user_mission_progress_user_mission_unique unique (user_id, mission_id)
);

create index user_mission_progress_user_status_idx
  on public.user_mission_progress (user_id, status);
create index user_mission_progress_mission_idx
  on public.user_mission_progress (mission_id);

create trigger user_mission_progress_set_updated_at
before update on public.user_mission_progress
for each row execute function public.set_updated_at();

create table public.mission_checklist_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  mission_id text not null,
  mission_task_id text not null,
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  primary key (user_id, mission_task_id),
  constraint mission_checklist_progress_task_mission_fk
    foreign key (mission_task_id, mission_id)
    references public.mission_tasks (id, mission_id)
    on delete cascade,
  constraint mission_checklist_progress_completion_time check (
    (is_completed and completed_at is not null)
    or (not is_completed and completed_at is null)
  )
);

create index mission_checklist_progress_user_mission_idx
  on public.mission_checklist_progress (user_id, mission_id);

create trigger mission_checklist_progress_set_updated_at
before update on public.mission_checklist_progress
for each row execute function public.set_updated_at();

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mission_id text references public.missions (id) on delete set null,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_seconds integer not null default 0,
  notes text not null default '',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint study_sessions_duration_nonnegative check (duration_seconds >= 0),
  constraint study_sessions_time_order check (
    ended_at is null or ended_at >= started_at
  ),
  constraint study_sessions_duration_matches_time check (
    ended_at is null
    or duration_seconds = pg_catalog.floor(
      extract(epoch from (ended_at - started_at))
    )::integer
  )
);

create index study_sessions_user_started_idx
  on public.study_sessions (user_id, started_at desc);
create index study_sessions_mission_idx
  on public.study_sessions (mission_id)
  where mission_id is not null;

create trigger study_sessions_set_updated_at
before update on public.study_sessions
for each row execute function public.set_updated_at();

create table public.mission_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mission_id text not null references public.missions (id) on delete cascade,
  title text not null default 'Personal notes',
  content text not null default '',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint mission_notes_title_length check (
    pg_catalog.char_length(title) between 1 and 120
  ),
  constraint mission_notes_content_length check (
    pg_catalog.char_length(content) <= 5000
  )
);

create index mission_notes_user_mission_idx
  on public.mission_notes (user_id, mission_id);

create trigger mission_notes_set_updated_at
before update on public.mission_notes
for each row execute function public.set_updated_at();

create table public.mission_evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mission_id text not null references public.missions (id) on delete cascade,
  evidence_type text not null,
  title text not null,
  external_url text,
  file_name text,
  storage_path text,
  file_type text,
  file_size bigint,
  description text not null default '',
  created_at timestamptz not null default pg_catalog.now(),
  constraint mission_evidence_type_valid
    check (evidence_type in ('link', 'file')),
  constraint mission_evidence_title_length check (
    pg_catalog.char_length(title) between 1 and 120
  ),
  constraint mission_evidence_size_valid check (
    file_size is null or file_size between 0 and 26214400
  ),
  constraint mission_evidence_source_consistent check (
    (
      evidence_type = 'link'
      and external_url is not null
      and external_url ~* '^https?://[^/\s?#]+'
      and file_name is null
      and storage_path is null
      and file_type is null
      and file_size is null
    )
    or (
      evidence_type = 'file'
      and external_url is null
      and file_name is not null
      and storage_path is not null
      and file_type is not null
      and file_size is not null
      and storage_path like user_id::text || '/missions/' || mission_id || '/%'
    )
  )
);

create unique index mission_evidence_storage_path_unique
  on public.mission_evidence (storage_path)
  where storage_path is not null;
create index mission_evidence_user_mission_idx
  on public.mission_evidence (user_id, mission_id, created_at desc);

alter table public.user_mission_progress enable row level security;
alter table public.mission_checklist_progress enable row level security;
alter table public.study_sessions enable row level security;
alter table public.mission_notes enable row level security;
alter table public.mission_evidence enable row level security;
