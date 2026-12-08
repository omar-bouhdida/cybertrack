import { ArrowUpRight, Clock3, Crosshair, Target } from 'lucide-react'
import type {
  MissionStatus,
  TodayMission,
} from '@/features/command-center/types'

interface TodayMissionCardProps {
  mission: TodayMission
  status: MissionStatus
  onOpenDetails: () => void
}

export function TodayMissionCard({
  mission,
  status,
  onOpenDetails,
}: TodayMissionCardProps) {
  return (
    <section className="relative mb-6 overflow-hidden rounded-2xl border border-primary/20 bg-card">
      <div className="pointer-events-none absolute -right-20 -top-32 size-80 rounded-full bg-primary/[0.08] blur-[90px]" />
      <div className="relative grid gap-6 p-5 sm:p-6 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/[0.09] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-primary">
              <Crosshair size={11} />
              Today&apos;s mission
            </span>
            <span className="text-[10px] font-medium text-slate-500">
              MISSION {String(mission.number).padStart(3, '0')}
            </span>
            {status === 'in_progress' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/20 bg-cyan/[0.07] px-2 py-1 text-[9px] font-medium text-cyan">
                <span className="size-1.5 rounded-full bg-cyan" />
                In progress
              </span>
            )}
          </div>
          <h2 className="max-w-2xl text-lg font-semibold tracking-[-0.02em] text-white sm:text-xl">
            {mission.title}
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Target size={12} className="text-cyan" />
              {mission.domain}
            </span>
            <span className="rounded-md border border-white/[0.08] px-2 py-1 text-[9px] font-medium text-slate-300">
              {mission.difficulty}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 size={12} />
              {mission.durationMinutes} min
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenDetails}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.035] px-4 text-[11px] font-semibold text-slate-100 transition hover:border-cyan/30 hover:bg-cyan/[0.06] hover:text-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan/70"
        >
          Open mission details <ArrowUpRight size={14} />
        </button>
      </div>
      <div className="relative grid gap-2 border-t border-white/[0.06] bg-[#0b1321]/40 px-5 py-4 sm:grid-cols-3 sm:px-6">
        {mission.objectives.map((objective, index) => (
          <div key={objective} className="flex gap-2.5 text-[10px] leading-4 text-slate-400">
            <span className="mt-px flex size-4 shrink-0 items-center justify-center rounded-full border border-white/[0.1] text-[8px] text-cyan">
              {index + 1}
            </span>
            {objective}
          </div>
        ))}
      </div>
    </section>
  )
}
