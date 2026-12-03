# CYBERTRACK

CYBERTRACK is a personal cybersecurity learning and operations dashboard. This
first milestone establishes the responsive application shell, design tokens,
and navigable placeholder routes. Workspace data and external integrations are
intentionally not connected yet.

## Development

```sh
npm install
npm run dev
```

Run the production type-check and build with `npm run build`, and lint with
`npm run lint`.

## Application structure

```text
src/
  app/                 # Application-level providers and routing
  components/
    layout/            # Responsive application shell, sidebar, and topbar
    ui/                # Shared presentation components
  config/              # Navigation and application configuration
  features/
    command-center/    # Command center page
    placeholder/       # Shared placeholder for unbuilt sections
  index.css            # Tailwind import and design tokens
```

Routes are declared in `src/app/App.tsx`; navigation labels, icons, and paths
are centralized in `src/config/navigation.ts`. Feature pages are kept separate
from the application layout so future work can grow without concentrating logic
in the entry component.

## UI foundation

Tailwind CSS v4 is integrated through the Vite plugin. Theme colors and shared
tokens are defined as CSS variables in `src/index.css`. The `@` alias points to
`src/`, and `components.json` contains the shadcn/ui generator configuration
using Lucide icons. Shared UI components can be added incrementally as product
workflows are implemented.
