import { ArrowRight, CalendarDays, Clock3, Route, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeading } from '@/components/ui/PageHeading'
import { ProgressBar } from '@/features/learning/components/ProgressBar'
import { useLearningService } from '@/features/learning/hooks/useLearningService'
import { LearningServiceStatus } from '@/features/learning/components/LearningServiceStatus'
import {
  calculateMissionProgress,
  calculatePhaseProgress,
} from '@/features/learning/utils/progress'

export function RoadmapPage() {
  const learning = useLearningService()
  if (
    !learning.snapshot ||
    !learning.service ||
    learning.lifecycle !== 'ready'
  ) {
    return (
      <LearningServiceStatus
        lifecycle={learning.lifecycle}
        connection={learning.connection}
        error={learning.error}
        retry={learning.retry}
      />
    )
  }
  const { snapshot, service } = learning
  const phases = service.getPhases()
  const missions = service.getMissions()
  const progress = calculateMissionProgress(snapshot)
  const phaseProgress = calculatePhaseProgress(snapshot)

  return (
    <>
      <LearningServiceStatus
        lifecycle={learning.lifecycle}
        connection={learning.connection}
        error={learning.error}
        retry={learning.retry}
      />
      <PageHeading
        eyebrow="Learning path · December 2026 — April 2027"
        title="My Roadmap"
        description="A five-phase security learning plan. Open any phase to review its objectives, practical work, tools, resources, and completion criteria."
        action={
          <Link
            to="/missions"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-white transition hover:bg-primary/90"
          >
            Browse missions <ArrowRight size={14} />
          </Link>
        }
      />

      <section className="mb-6 grid gap-4 rounded-2xl border border-white/[0.07] bg-card p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
        <div>
          <div className="flex items-center gap-2 text-cyan">
            <Route size={16} />
            <h2 className="text-[13px] font-semibold text-slate-100">
              Five phases · 100 learning days
            </h2>
          </div>
          <p className="mt-2 max-w-2xl text-[11px] leading-5 text-muted-foreground">
            Twenty weekday missions are scheduled in each phase month. Every
            day now has detailed learning content, practical tasks, validation,
            security concepts, deliverables, and resources.
          </p>
        </div>
        <div className="flex gap-2">
          <div className="min-w-[92px] rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2">
            <p className="text-[9px] text-muted-foreground">Overall</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {progress.completionPercent}%
            </p>
          </div>
          <div className="min-w-[92px] rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2">
            <p className="text-[9px] text-muted-foreground">Authored</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {progress.authored} / {progress.total}
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="phase-timeline-title" className="mb-7">
        <div className="mb-4">
          <h2
            id="phase-timeline-title"
            className="text-sm font-semibold text-slate-100"
          >
            Learning timeline
          </h2>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Select a phase to inspect its full learning plan.
          </p>
        </div>
        <div className="relative">
          <div className="absolute bottom-0 left-[17px] top-5 w-px bg-white/[0.1] sm:hidden" />
          <div className="absolute left-[8%] right-[8%] top-5 hidden h-px bg-white/[0.1] lg:block" />
          <ol className="relative grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
            {phases.map((phase) => {
              const phaseStats = phaseProgress.find(
                (item) => item.phaseId === phase.id,
              )
              const authoredInPhase = missions.filter(
                (mission) => mission.phaseId === phase.id,
              ).length

              return (
                <li key={phase.id}>
                  <Link
                    to={`/roadmap/${phase.id}`}
                    className="group relative block rounded-xl border border-white/[0.07] bg-card p-4 pl-12 transition hover:border-cyan/25 hover:bg-[#142033] sm:pl-4"
                  >
                    <span className="absolute left-3 top-4 z-10 flex size-8 items-center justify-center rounded-full border border-cyan/25 bg-[#0d1726] text-[10px] font-semibold text-cyan shadow-[0_0_16px_rgba(34,211,238,0.08)] sm:static sm:mb-4">
                      {String(phase.order).padStart(2, '0')}
                    </span>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-cyan">
                        {phase.month} {phase.year}
                      </p>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[9px] text-slate-500">
                        <Clock3 size={11} /> 1 month
                      </span>
                    </div>
                    <h3 className="mt-2 min-h-9 text-[12px] font-semibold leading-4 text-slate-100 group-hover:text-white">
                      {phase.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 min-h-[54px] text-[10px] leading-[18px] text-muted-foreground">
                      {phase.description}
                    </p>
                    <div className="mt-4 border-t border-white/[0.06] pt-3">
                      <ProgressBar
                        label="Phase progress"
                        value={phaseStats?.completionPercent ?? 0}
                        detail={`${phaseStats?.completionPercent ?? 0}%`}
                      />
                      <div className="mt-3 flex items-center justify-between text-[9px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={11} />
                          {phase.scheduledMissionCount} weekdays
                        </span>
                        <span>
                          {authoredInPhase} authored
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-white/[0.07] bg-card p-5">
          <div className="flex items-center gap-2">
            <Target size={15} className="text-primary" />
            <h2 className="text-[12px] font-semibold text-slate-100">
              Progress is earned, not seeded
            </h2>
          </div>
          <p className="mt-2 text-[10px] leading-5 text-muted-foreground">
            The development dataset starts with no completed missions. Your
            completion percentage changes only when you finish an authored
            mission’s practical checklist.
          </p>
        </article>
        <article className="rounded-xl border border-white/[0.07] bg-card p-5">
          <div className="flex items-center gap-2">
            <CalendarDays size={15} className="text-cyan" />
            <h2 className="text-[12px] font-semibold text-slate-100">
              See the learning calendar
            </h2>
          </div>
          <p className="mt-2 text-[10px] leading-5 text-muted-foreground">
            Scheduled weekdays are grouped by phase month. Unwritten slots stay
            visible as curriculum in progress; they are not presented as
            completed or available missions.
          </p>
          <Link
            to="/missions/calendar"
            className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-medium text-cyan hover:text-cyan/80"
          >
            Open calendar <ArrowRight size={12} />
          </Link>
        </article>
      </section>
    </>
  )
}
