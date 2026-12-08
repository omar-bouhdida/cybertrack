import type { MissionStatus } from '@/features/learning/types'

const statusPresentation: Record<
  MissionStatus,
  { label: string; className: string }
> = {
  available: {
    label: 'Available',
    className: 'border-blue/20 bg-blue/[0.08] text-blue',
  },
  in_progress: {
    label: 'In Progress',
    className: 'border-cyan/20 bg-cyan/[0.08] text-cyan',
  },
  completed: {
    label: 'Completed',
    className: 'border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300',
  },
  skipped: {
    label: 'Skipped',
    className: 'border-white/[0.1] bg-white/[0.04] text-slate-400',
  },
}

interface MissionStatusBadgeProps {
  status: MissionStatus
}

export function MissionStatusBadge({ status }: MissionStatusBadgeProps) {
  const presentation = statusPresentation[status] ?? {
    label: 'Unknown status',
    className: 'border-amber-400/20 bg-amber-400/[0.08] text-amber-200',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-medium ${presentation.className}`}
      role={presentation.label === 'Unknown status' ? 'alert' : undefined}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {presentation.label}
    </span>
  )
}
