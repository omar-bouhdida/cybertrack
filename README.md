# CYBERTRACK

CYBERTRACK is a personal cybersecurity learning and operations dashboard. This
project contains a responsive application shell, a data-driven Command Center,
working roadmap and daily-mission learning modules, local Supabase
authentication, and profile management. Mission persistence remains in the
existing development state until its dedicated migration milestone.

## Development

```sh
npm install
npm run dev
```

For local Supabase authentication:

```powershell
supabase start --workdir C:\cybertrack
supabase migration up --workdir C:\cybertrack
Copy-Item .env.example .env.local
```

Set only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`.
Use `http://127.0.0.1:54321` and the local anon/publishable key from
`supabase status --workdir C:\cybertrack`. Never place
`SUPABASE_SERVICE_ROLE_KEY` or `SECRET_KEY` in a Vite variable.

Run the production type-check and build with `npm run build`, and lint with
`npm run lint`. Validate the complete learning curriculum with
`npm run validate:curriculum`.

## Application structure

```text
src/
  app/                 # Application-level providers and routing
  components/
    layout/            # Responsive application shell, sidebar, and topbar
    ui/                # Shared presentation components
  config/              # Navigation and application configuration
  features/
    command-center/
      components/      # Roadmap, mission, action, and analytics panels
      data/            # Typed development seed data
      hooks/           # Local dashboard state
      utils/           # Chart-ready analytics selectors
    learning/
      components/      # Shared roadmap and mission UI
      data/            # Typed phases and authored mission curriculum
      hooks/           # Development service subscription
      pages/           # Roadmap, mission list, calendar, and detail routes
      services/        # In-memory development learning service
      utils/           # Schedule generation, filters, and progress selectors
    placeholder/       # Shared placeholder for unbuilt sections
  index.css            # Tailwind import and design tokens
```

Routes are declared in `src/app/App.tsx`; navigation labels, icons, and paths
are centralized in `src/config/navigation.ts`. Feature pages are kept separate
from the application layout so future work can grow without concentrating logic
in the entry component.

## Command Center data

The Command Center uses typed seed data from
`src/features/command-center/data/developmentDashboardData.ts`. It starts with
zero completed missions and no study sessions, projects, notes, or activity.
Form submissions and starting the sample mission update in-memory development
state only; refreshing the page resets it. State, UI components, and analytics
selectors are separated so a future data provider can replace the development
source without coupling persistence to the charts or forms.

The Recharts analytics panel is lazy-loaded so it does not inflate the initial
application bundle.

## Roadmap and daily missions

The learning module defines five phases from December 2026 through April 2027
and a 100-slot weekday curriculum schedule (20 weekdays per phase month). All
100 mission days have typed, detailed development content across the five
months.

Phase content and authored missions are separated under
`src/features/learning/data/`. Schedule generation, filtering, and progress
calculations live in `utils/`, while `developmentLearningService.ts` owns
mission status, checklist, timer, notes, and evidence-link state. These
interactions use volatile in-memory state only and reset on refresh; they are
not persisted and do not call Supabase. Pages subscribe through the learning
service hook so a future data provider can replace the development service
without duplicating business logic in UI components.

## UI foundation

Tailwind CSS v4 is integrated through the Vite plugin. Theme colors and shared
tokens are defined as CSS variables in `src/index.css`. The `@` alias points to
`src/`, and `components.json` contains the shadcn/ui generator configuration
using Lucide icons. Shared UI components can be added incrementally as product
workflows are implemented.
