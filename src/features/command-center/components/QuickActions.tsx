import {
  BookPlus,
  Clock3,
  Crosshair,
  FolderPlus,
  type LucideIcon,
} from 'lucide-react'

export type QuickActionKind = 'mission' | 'project' | 'study' | 'note'

interface QuickActionsProps {
  onSelect: (action: QuickActionKind) => void
}

const actions: {
  id: QuickActionKind
  label: string
  description: string
  icon: LucideIcon
  color: string
}[] = [
  {
    id: 'mission',
    label: 'Start a mission',
    description: 'Open today’s learning mission',
    icon: Crosshair,
    color: 'text-primary bg-primary/[0.1]',
  },
  {
    id: 'project',
    label: 'Add a project',
    description: 'Track a security project',
    icon: FolderPlus,
    color: 'text-purple bg-purple/[0.1]',
  },
  {
    id: 'study',
    label: 'Record a study session',
    description: 'Log time spent learning',
    icon: Clock3,
    color: 'text-cyan bg-cyan/[0.1]',
  },
  {
    id: 'note',
    label: 'Create a technical note',
    description: 'Capture a useful detail',
    icon: BookPlus,
    color: 'text-blue bg-blue/[0.1]',
  },
]

export function QuickActions({ onSelect }: QuickActionsProps) {
  return (
    <section className="mb-6">
      <div className="mb-3">
        <h2 className="text-sm font-semibold text-slate-100">Quick actions</h2>
        <p className="mt-1 text-[10px] text-muted-foreground">
          Add to your personal learning workspace
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {actions.map((action) => {
          const Icon = action.icon
          return (
            <button
              key={action.id}
              type="button"
              onClick={() => onSelect(action.id)}
              className="group flex min-w-0 items-center gap-3 rounded-xl border border-white/[0.07] bg-card p-3.5 text-left transition hover:border-white/[0.13] hover:bg-[#162235] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan/70"
            >
              <span
                className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${action.color}`}
              >
                <Icon size={16} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[11px] font-semibold text-slate-200 group-hover:text-white">
                  {action.label}
                </span>
                <span className="mt-1 block truncate text-[9px] text-muted-foreground">
                  {action.description}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
