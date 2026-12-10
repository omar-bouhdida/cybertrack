create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint profiles_username_format check (
    username is null or username ~ '^[A-Za-z0-9_]{3,32}$'
  ),
  constraint profiles_full_name_length check (
    full_name is null or pg_catalog.char_length(full_name) <= 120
  )
);

create unique index profiles_username_lower_unique
  on public.profiles (pg_catalog.lower(username))
  where username is not null;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.create_profile_for_new_user()
  from public, anon, authenticated;

create trigger on_auth_user_created_create_profile
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

create table public.learning_phases (
  id text primary key,
  title text not null,
  description text not null,
  phase_number smallint not null unique,
  start_date date not null,
  end_date date not null,
  scheduled_mission_count smallint not null,
  publication_state text not null default 'published',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint learning_phases_number_positive check (phase_number > 0),
  constraint learning_phases_dates_valid check (end_date >= start_date),
  constraint learning_phases_mission_count_positive
    check (scheduled_mission_count > 0),
  constraint learning_phases_publication_state_valid
    check (publication_state in ('draft', 'published', 'retired'))
);

create trigger learning_phases_set_updated_at
before update on public.learning_phases
for each row execute function public.set_updated_at();

create table public.phase_content_items (
  id uuid primary key default gen_random_uuid(),
  phase_id text not null references public.learning_phases (id) on delete cascade,
  content_type text not null,
  position smallint not null,
  content text not null,
  created_at timestamptz not null default pg_catalog.now(),
  constraint phase_content_items_type_valid check (
    content_type in (
      'learning_objective',
      'technical_subject',
      'required_tool',
      'practical_exercise',
      'associated_project',
      'monthly_deliverable',
      'completion_criterion'
    )
  ),
  constraint phase_content_items_position_valid check (position > 0),
  constraint phase_content_items_order_unique
    unique (phase_id, content_type, position)
);

create index phase_content_items_phase_idx
  on public.phase_content_items (phase_id, content_type, position);

create table public.phase_resources (
  id uuid primary key default gen_random_uuid(),
  phase_id text not null references public.learning_phases (id) on delete cascade,
  title text not null,
  resource_type text not null default 'other',
  url text not null,
  description text,
  position smallint not null,
  created_at timestamptz not null default pg_catalog.now(),
  constraint phase_resources_position_valid check (position > 0),
  constraint phase_resources_url_http check (url ~* '^https?://'),
  constraint phase_resources_order_unique unique (phase_id, position)
);

create table public.missions (
  id text primary key,
  phase_id text not null references public.learning_phases (id) on delete restrict,
  day_number smallint not null unique,
  title text not null,
  description text not null,
  difficulty text not null,
  estimated_duration integer not null,
  scheduled_date date not null unique,
  category text not null,
  environment_setup text not null,
  starter_data text,
  publication_state text not null default 'published',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint missions_day_number_valid check (day_number between 1 and 100),
  constraint missions_difficulty_valid
    check (difficulty in ('Beginner', 'Intermediate', 'Advanced')),
  constraint missions_duration_positive check (estimated_duration > 0),
  constraint missions_category_valid check (
    category in (
      'Linux Security',
      'Cybersecurity Foundations',
      'Networking',
      'Penetration Testing',
      'Active Directory',
      'AI Security',
      'SOC & Blue Team',
      'Digital Forensics',
      'Azure Cloud Security'
    )
  ),
  constraint missions_publication_state_valid
    check (publication_state in ('draft', 'published', 'retired'))
);

create index missions_phase_day_idx on public.missions (phase_id, day_number);
create index missions_publication_day_idx
  on public.missions (publication_state, day_number);

create trigger missions_set_updated_at
before update on public.missions
for each row execute function public.set_updated_at();

create or replace function public.validate_mission_schedule()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  phase_start date;
  phase_end date;
  phase_count smallint;
  preceding_mission_count integer;
begin
  select
    phase.start_date,
    phase.end_date,
    phase.scheduled_mission_count,
    coalesce(
      (
        select pg_catalog.sum(previous_phase.scheduled_mission_count)
        from public.learning_phases as previous_phase
        where previous_phase.phase_number < phase.phase_number
      ),
      0
    )
  into
    phase_start,
    phase_end,
    phase_count,
    preceding_mission_count
  from public.learning_phases as phase
  where phase.id = new.phase_id;

  if not found then
    raise exception 'Unknown learning phase: %', new.phase_id
      using errcode = '23503';
  end if;

  if new.scheduled_date < phase_start or new.scheduled_date > phase_end then
    raise exception 'Mission date must fall within its learning phase.'
      using errcode = '23514';
  end if;

  if extract(isodow from new.scheduled_date) not between 1 and 5 then
    raise exception 'Mission schedule dates must be weekdays.'
      using errcode = '23514';
  end if;

  if new.day_number not between
    preceding_mission_count + 1 and preceding_mission_count + phase_count
  then
    raise exception 'Mission day does not belong to its assigned phase.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger missions_validate_schedule
before insert or update of phase_id, day_number, scheduled_date
on public.missions
for each row execute function public.validate_mission_schedule();

create table public.mission_content_items (
  id uuid primary key default gen_random_uuid(),
  mission_id text not null references public.missions (id) on delete cascade,
  content_type text not null,
  position smallint not null,
  content text not null,
  created_at timestamptz not null default pg_catalog.now(),
  constraint mission_content_items_type_valid check (
    content_type in (
      'prerequisite',
      'tool',
      'instruction',
      'validation_step',
      'expected_result',
      'security_concept',
      'deliverable',
      'documentation_requirement'
    )
  ),
  constraint mission_content_items_position_valid check (position > 0),
  constraint mission_content_items_order_unique
    unique (mission_id, content_type, position)
);

create index mission_content_items_mission_idx
  on public.mission_content_items (mission_id, content_type, position);

create table public.mission_tasks (
  id text primary key,
  mission_id text not null references public.missions (id) on delete cascade,
  position smallint not null,
  title text not null,
  created_at timestamptz not null default pg_catalog.now(),
  constraint mission_tasks_position_valid check (position > 0),
  constraint mission_tasks_order_unique unique (mission_id, position),
  constraint mission_tasks_id_mission_unique unique (id, mission_id)
);

create index mission_tasks_mission_idx
  on public.mission_tasks (mission_id, position);

create table public.mission_resources (
  id uuid primary key default gen_random_uuid(),
  mission_id text not null references public.missions (id) on delete cascade,
  title text not null,
  resource_type text not null default 'other',
  url text not null,
  description text,
  position smallint not null,
  created_at timestamptz not null default pg_catalog.now(),
  constraint mission_resources_position_valid check (position > 0),
  constraint mission_resources_url_http check (url ~* '^https?://'),
  constraint mission_resources_order_unique unique (mission_id, position)
);

create index mission_resources_mission_idx
  on public.mission_resources (mission_id, position);

create table public.mission_tags (
  id uuid primary key default gen_random_uuid(),
  mission_id text not null references public.missions (id) on delete cascade,
  tag text not null,
  created_at timestamptz not null default pg_catalog.now(),
  constraint mission_tags_value_not_blank check (pg_catalog.btrim(tag) <> ''),
  constraint mission_tags_unique unique (mission_id, tag)
);

create index mission_tags_tag_idx on public.mission_tags (tag);

alter table public.profiles enable row level security;
alter table public.learning_phases enable row level security;
alter table public.phase_content_items enable row level security;
alter table public.phase_resources enable row level security;
alter table public.missions enable row level security;
alter table public.mission_content_items enable row level security;
alter table public.mission_tasks enable row level security;
alter table public.mission_resources enable row level security;
alter table public.mission_tags enable row level security;
