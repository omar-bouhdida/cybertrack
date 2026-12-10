create table public.security_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text not null default '',
  category text not null,
  difficulty text,
  status text not null default 'planned',
  start_date date,
  completion_date date,
  repository_url text,
  documentation_url text,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint security_projects_title_length check (
    pg_catalog.char_length(title) between 1 and 160
  ),
  constraint security_projects_category_not_blank check (
    pg_catalog.btrim(category) <> ''
  ),
  constraint security_projects_difficulty_valid check (
    difficulty is null or difficulty in ('Beginner', 'Intermediate', 'Advanced')
  ),
  constraint security_projects_status_valid check (
    status in ('planned', 'in_progress', 'completed', 'on_hold', 'archived')
  ),
  constraint security_projects_completion_date_order check (
    completion_date is null or start_date is null or completion_date >= start_date
  ),
  constraint security_projects_repository_url_valid check (
    repository_url is null or repository_url ~* '^https?://[^/\s?#]+'
  ),
  constraint security_projects_documentation_url_valid check (
    documentation_url is null or documentation_url ~* '^https?://[^/\s?#]+'
  ),
  constraint security_projects_id_user_unique unique (id, user_id)
);

create index security_projects_user_status_idx
  on public.security_projects (user_id, status, updated_at desc);

create trigger security_projects_set_updated_at
before update on public.security_projects
for each row execute function public.set_updated_at();

create table public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null,
  title text not null,
  description text not null default '',
  position integer not null,
  status text not null default 'available',
  completed_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint project_tasks_owner_project_fk
    foreign key (project_id, user_id)
    references public.security_projects (id, user_id)
    on delete cascade,
  constraint project_tasks_title_length check (
    pg_catalog.char_length(title) between 1 and 240
  ),
  constraint project_tasks_position_valid check (position > 0),
  constraint project_tasks_status_valid check (
    status in ('available', 'in_progress', 'completed', 'skipped')
  ),
  constraint project_tasks_completion_time check (
    (status = 'completed' and completed_at is not null)
    or (status <> 'completed' and completed_at is null)
  )
);

create index project_tasks_project_order_idx
  on public.project_tasks (project_id, position);

create trigger project_tasks_set_updated_at
before update on public.project_tasks
for each row execute function public.set_updated_at();

create table public.project_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null,
  title text not null,
  content text not null default '',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint project_notes_owner_project_fk
    foreign key (project_id, user_id)
    references public.security_projects (id, user_id)
    on delete cascade,
  constraint project_notes_title_length check (
    pg_catalog.char_length(title) between 1 and 160
  )
);

create index project_notes_user_project_idx
  on public.project_notes (user_id, project_id, updated_at desc);

create trigger project_notes_set_updated_at
before update on public.project_notes
for each row execute function public.set_updated_at();

create table public.project_evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null,
  title text not null,
  external_url text,
  file_name text,
  storage_path text,
  file_type text,
  file_size bigint,
  description text not null default '',
  created_at timestamptz not null default pg_catalog.now(),
  constraint project_evidence_owner_project_fk
    foreign key (project_id, user_id)
    references public.security_projects (id, user_id)
    on delete cascade,
  constraint project_evidence_title_length check (
    pg_catalog.char_length(title) between 1 and 160
  ),
  constraint project_evidence_size_valid check (
    file_size is null or file_size between 0 and 26214400
  ),
  constraint project_evidence_source_consistent check (
    (
      external_url is not null
      and external_url ~* '^https?://[^/\s?#]+'
      and file_name is null
      and storage_path is null
      and file_type is null
      and file_size is null
    )
    or (
      external_url is null
      and file_name is not null
      and storage_path is not null
      and file_type is not null
      and file_size is not null
      and storage_path like user_id::text || '/projects/' || project_id::text || '/%'
    )
  )
);

create unique index project_evidence_storage_path_unique
  on public.project_evidence (storage_path)
  where storage_path is not null;
create index project_evidence_user_project_idx
  on public.project_evidence (user_id, project_id, created_at desc);

create table public.learning_platforms (
  id text primary key,
  name text not null unique,
  website_url text not null,
  created_at timestamptz not null default pg_catalog.now(),
  constraint learning_platforms_url_http
    check (website_url ~* '^https?://[^/\s?#]+')
);

insert into public.learning_platforms (id, name, website_url)
values ('tryhackme', 'TryHackMe', 'https://tryhackme.com/')
on conflict (id) do nothing;

create table public.external_learning_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  platform_id text not null references public.learning_platforms (id)
    on delete restrict,
  mission_id text references public.missions (id) on delete set null,
  activity_name text not null,
  activity_url text,
  difficulty text,
  status text not null default 'planned',
  completion_date date,
  notes text not null default '',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint external_learning_activities_name_length check (
    pg_catalog.char_length(activity_name) between 1 and 200
  ),
  constraint external_learning_activities_url_valid check (
    activity_url is null or activity_url ~* '^https?://[^/\s?#]+'
  ),
  constraint external_learning_activities_difficulty_valid check (
    difficulty is null or difficulty in ('Beginner', 'Intermediate', 'Advanced')
  ),
  constraint external_learning_activities_status_valid check (
    status in ('planned', 'in_progress', 'completed', 'skipped')
  ),
  constraint external_learning_activities_completion_date check (
    (status = 'completed' and completion_date is not null)
    or (status <> 'completed' and completion_date is null)
  )
);

create index external_learning_activities_user_status_idx
  on public.external_learning_activities (user_id, status, completion_date);
create index external_learning_activities_mission_idx
  on public.external_learning_activities (mission_id)
  where mission_id is not null;

create trigger external_learning_activities_set_updated_at
before update on public.external_learning_activities
for each row execute function public.set_updated_at();

create table public.knowledge_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint knowledge_categories_name_length check (
    pg_catalog.char_length(name) between 1 and 80
  ),
  constraint knowledge_categories_id_user_unique unique (id, user_id)
);

create unique index knowledge_categories_user_name_unique
  on public.knowledge_categories (user_id, pg_catalog.lower(name));

create trigger knowledge_categories_set_updated_at
before update on public.knowledge_categories
for each row execute function public.set_updated_at();

create table public.knowledge_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid,
  related_mission_id text references public.missions (id) on delete set null,
  title text not null,
  content text not null,
  tags text[] not null default array[]::text[],
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint knowledge_entries_category_owner_fk
    foreign key (category_id, user_id)
    references public.knowledge_categories (id, user_id)
    on delete set null (category_id),
  constraint knowledge_entries_title_length check (
    pg_catalog.char_length(title) between 1 and 200
  )
);

create index knowledge_entries_user_updated_idx
  on public.knowledge_entries (user_id, updated_at desc);
create index knowledge_entries_category_idx
  on public.knowledge_entries (category_id)
  where category_id is not null;
create index knowledge_entries_tags_gin_idx
  on public.knowledge_entries using gin (tags);

create trigger knowledge_entries_set_updated_at
before update on public.knowledge_entries
for each row execute function public.set_updated_at();

create table public.documentation_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid,
  related_mission_id text references public.missions (id) on delete set null,
  title text not null,
  document_type text not null default 'guide',
  content text not null,
  tags text[] not null default array[]::text[],
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint documentation_entries_category_owner_fk
    foreign key (category_id, user_id)
    references public.knowledge_categories (id, user_id)
    on delete set null (category_id),
  constraint documentation_entries_title_length check (
    pg_catalog.char_length(title) between 1 and 200
  ),
  constraint documentation_entries_type_valid check (
    document_type in ('guide', 'procedure', 'runbook', 'reference', 'finding')
  )
);

create index documentation_entries_user_updated_idx
  on public.documentation_entries (user_id, updated_at desc);
create index documentation_entries_tags_gin_idx
  on public.documentation_entries using gin (tags);

create trigger documentation_entries_set_updated_at
before update on public.documentation_entries
for each row execute function public.set_updated_at();

create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'dark',
  timezone text not null default 'UTC',
  language text not null default 'en',
  notification_preferences jsonb not null default '{}'::jsonb,
  dashboard_preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint user_preferences_theme_valid
    check (theme in ('dark', 'light', 'system')),
  constraint user_preferences_timezone_nonblank
    check (pg_catalog.btrim(timezone) <> ''),
  constraint user_preferences_language_nonblank
    check (pg_catalog.btrim(language) <> ''),
  constraint user_preferences_notifications_object
    check (pg_catalog.jsonb_typeof(notification_preferences) = 'object'),
  constraint user_preferences_dashboard_object
    check (pg_catalog.jsonb_typeof(dashboard_preferences) = 'object')
);

create trigger user_preferences_set_updated_at
before update on public.user_preferences
for each row execute function public.set_updated_at();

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
