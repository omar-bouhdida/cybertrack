# CYBERTRACK database schema

The original 24 domain tables are preserved. The hardening migrations add the
operational `evidence_storage_deletion_queue` and
`evidence_storage_deletion_attempts` tables for durable Storage cleanup and
audit history. All 26 public tables have RLS enabled.

## Tables

### Identity

- `profiles`: one profile per `auth.users.id`; case-insensitive optional
  username.

### Shared curriculum

- `learning_phases`
- `phase_content_items`
- `phase_resources`
- `missions`
- `mission_content_items`
- `mission_tasks`
- `mission_resources`
- `mission_tags`

Phases contain ordered objective, subject, tool, exercise, project, deliverable,
and completion-criterion rows. Missions reference a phase and have a unique
day number and schedule date. Their content, ordered tasks, resources, and tags
are separate child tables. Curriculum is published/read-only for client roles.

`mission_tasks.is_optional` defaults to `false`; existing tasks remain
mandatory. This allows future optional tasks without weakening completion
checks for the current curriculum.

### User learning data

- `user_mission_progress`
- `mission_checklist_progress`
- `study_sessions`
- `mission_notes`
- `mission_evidence`

User records reference `auth.users` and, where applicable, a mission. Checklist
rows reference `(mission_task_id, mission_id)` together to prevent pairing a
task with the wrong mission. Completed progress requires a timestamp; the
hardening trigger additionally requires all non-optional tasks to have
completed checklist rows. Checklist rows cannot be removed or unchecked while
their mission remains completed.

### Projects

- `security_projects`
- `project_tasks`
- `project_notes`
- `project_evidence`

Project children reference `(project_id, user_id)` to bind them to a project
owned by the same user.

### External learning

- `learning_platforms`
- `external_learning_activities`

The platform lookup is shared and read-only; user activities are owner-scoped.

### Knowledge and settings

- `knowledge_categories`
- `knowledge_entries`
- `documentation_entries`
- `user_preferences`

Knowledge and documentation entries may reference a category and mission.
Composite category foreign keys enforce category ownership.

### Operational cleanup

- `evidence_storage_deletion_queue`: stores pending evidence-file deletion
  requests and retry state. It has no `auth.users` foreign key so account
  deletion cannot cascade away a pending cleanup job. It is not client-readable
  or writable.
- `evidence_storage_deletion_attempts`: append-preserving attempt outcomes,
  claim tokens, lease expirations, and manual retry history. It references
  the queue, not Auth or Storage. It is not client-readable or writable.

## Relationships

- `profiles.id → auth.users.id` (cascade).
- `phase_content_items.phase_id` and `phase_resources.phase_id →
  learning_phases.id` (cascade).
- `missions.phase_id → learning_phases.id` (restrict).
- Mission content, tasks, resources, and tags reference `missions.id`
  (cascade).
- `user_mission_progress`, checklist progress, study sessions, mission notes,
  and mission evidence reference the user; mission references cascade except
  study-session mission references, which set null.
- Checklist progress references the composite mission-task key and cascades.
- `security_projects.user_id → auth.users.id`; project children reference the
  composite `(id, user_id)` project key and cascade.
- External activities reference the user, a platform (restrict), and an
  optional mission (set null).
- Knowledge categories reference the user. Knowledge and documentation rows
  reference the user, optional mission (set null), and optional
  `(category_id, user_id)` category (set null for `category_id` only).
- `user_preferences.user_id → auth.users.id` (cascade).
- Evidence metadata has no FK to `storage.objects`; the deletion outbox and
  trusted worker provide cross-system cleanup.

The original schema has 33 foreign keys. The queue intentionally adds no
foreign key to Auth or Storage; attempt history references its queue row and
prevents that row from being deleted.

## Important constraints

- Phase numbers, mission day numbers, and mission schedule dates are unique.
- Mission schedule validation requires a date inside its phase, a weekday,
  and a day number in that phase's assigned range.
- Curriculum publication state is `draft`, `published`, or `retired`;
  mission difficulty and category values are constrained.
- URL fields require HTTP(S). Phase and mission curriculum resources
  additionally require a non-empty DNS-style host or bracketed IPv6 literal,
  with an optional numeric port; embedded credentials are rejected.
- Evidence records distinguish external links from files and constrain file
  paths to the owning user's mission/project prefix.
- Evidence files are limited to 25 MiB, matching the private bucket limit.
- Progress status, timestamps, study-session duration, project/task status,
  preferences JSON object shape, and other domain fields are constrained in
  their table definitions.
- The hardening migration fails before changing data if it finds invalid
  existing resource URLs or completed progress that lacks required checklist
  completion.

## Explicit indexes retained

After removal of the four redundant indexes, the curriculum indexes are
`profiles_username_lower_unique`, `missions_phase_day_idx`,
`missions_publication_day_idx`, and `mission_tags_tag_idx`. The progress and
evidence indexes are `user_mission_progress_user_status_idx`,
`user_mission_progress_mission_idx`,
`mission_checklist_progress_user_mission_idx`,
`study_sessions_user_started_idx`, `study_sessions_mission_idx`,
`mission_notes_user_mission_idx`, `mission_evidence_storage_path_unique`,
and `mission_evidence_user_mission_idx`.

Project and knowledge indexes are `security_projects_user_status_idx`,
`project_tasks_project_order_idx`, `project_notes_user_project_idx`,
`project_evidence_storage_path_unique`, `project_evidence_user_project_idx`,
`external_learning_activities_user_status_idx`,
`external_learning_activities_mission_idx`,
`knowledge_categories_user_name_unique`,
`knowledge_entries_user_updated_idx`, `knowledge_entries_category_idx`,
`knowledge_entries_tags_gin_idx`,
`documentation_entries_user_updated_idx`, and
`documentation_entries_tags_gin_idx`.

The queue uses `evidence_storage_deletion_queue_pending_path_unique` and
`evidence_storage_deletion_queue_claim_idx`; attempt history uses
`evidence_storage_deletion_attempts_job_history_idx`. Primary keys and declared
unique constraints provide their own indexes. The removed
`phase_content_items_phase_idx`, `mission_content_items_mission_idx`,
`mission_tasks_mission_idx`, and `mission_resources_mission_idx` duplicated
unique-constraint indexes with the same leading columns.
