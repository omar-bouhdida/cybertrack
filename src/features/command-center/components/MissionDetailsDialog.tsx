import { CheckCircle2, Clock3, Play, Target } from 'lucide-react'
import { Dialog } from '@/components/ui/Dialog'
import type {
  MissionStatus,
  TodayMission,
} from '@/features/command-center/types'

interface MissionDetailsDialogProps {
  mission: TodayMission
  status: MissionStatus
  onStart: () => void
  onClose: () => void
}

export function MissionDetailsDialog({
  mission,
  status,
  onStart,
  onClose,
}: MissionDetailsDialogProps) {
  return (
    <Dialog
      title={`Mission ${String(mission.number).padStart(3, '0')}`}
      description="Development mission preview · progress is stored for this session only."
      onClose={onClose}
    >
      <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] px-2 py-1 text-slate-300">
          <Target size={12} className="text-cyan" />
          {mission.domain}
        </span>
        <span className="rounded-md border border-white/[0.08] px-2 py-1">
          {mission.difficulty}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock3 size={12} />
          {mission.durationMinutes} min
        </span>
      </div>
      <h3 className="mt-4 text-base font-semibold leading-snug text-white">
        {mission.title}
      </h3>
      <div className="mt-5">
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          Objectives
        </p>
        <ol className="space-y-3">
          {mission.objectives.map((objective, index) => (
            <li
              key={objective}
              className="flex items-start gap-3 text-[11px] leading-5 text-slate-300"
            >
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-white/[0.1] text-[9px] text-cyan">
                {index + 1}
              </span>
              {objective}
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
        {status === 'in_progress' ? (
          <p className="inline-flex items-center gap-2 text-[11px] font-medium text-cyan">
            <CheckCircle2 size={15} />
            Mission is in progress
          </p>
        ) : (
          <span className="text-[10px] text-muted-foreground">
            Starting updates your local roadmap.
          </span>
        )}
        {status === 'planned' && (
          <button
            type="button"
            onClick={onStart}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-[11px] font-semibold text-white transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
          >
            <Play size={13} fill="currentColor" />
            Start mission
          </button>
        )}
      </div>
    </Dialog>
  )
}
