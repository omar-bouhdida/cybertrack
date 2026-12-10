import { useMemo, useState } from 'react'
import {
  CalendarDays,
  ChevronRight,
  Clock3,
  Search,
  Target,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeading } from '@/components/ui/PageHeading'
import { MissionStatusBadge } from '@/features/learning/components/MissionStatusBadge'
import { ProgressBar } from '@/features/learning/components/ProgressBar'
import { cybersecurityDomains } from '@/features/learning/types'
import type {
  MissionDifficulty,
  MissionStatus,
} from '@/features/learning/types'
import { useLearningService } from '@/features/learning/hooks/useLearningService'
import { LearningServiceStatus } from '@/features/learning/components/LearningServiceStatus'
import { filterMissions } from '@/features/learning/utils/missionFilters'
import { calculateMissionProgress } from '@/features/learning/utils/progress'

const statusOptions: { value: MissionStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'available', label: 'Available' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'skipped', label: 'Skipped' },
]

const difficultyOptions: { value: MissionDifficulty | 'all'; label: string }[] = [
  { value: 'all', label: 'All difficulties' },
  { value: 'Beginner', label: 'Beginner' },
  { value: 'Intermediate', label: 'Intermediate' },
  { value: 'Advanced', label: 'Advanced' },
]

const selectClass =
  'h-10 w-full rounded-lg border border-white/[0.09] bg-[#0d1422] px-3 text-[10px] text-slate-300 outline-none focus:border-cyan/40 sm:w-auto'

export function MissionsPage() {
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

  return (
    <>
      <LearningServiceStatus
        lifecycle={learning.lifecycle}
        connection={learning.connection}
        error={learning.error}
        retry={learning.retry}
      />
      <MissionsPageContent
        snapshot={learning.snapshot}
        service={learning.service}
      />
    </>
  )
}

function MissionsPageContent({
  snapshot,
  service,
}: {
  snapshot: NonNullable<ReturnType<typeof useLearningService>['snapshot']>
  service: NonNullable<ReturnType<typeof useLearningService>['service']>
}) {
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<MissionStatus | 'all'>('all')
  const [domain, setDomain] = useState('all')
  const [difficulty, setDifficulty] = useState<MissionDifficulty | 'all'>('all')
  const [phaseId, setPhaseId] = useState(searchParams.get('phase') ?? 'all')
  const missions = service.getMissions()
  const phases = service.getPhases()
  const summary = calculateMissionProgress(snapshot)
  const filteredMissions = useMemo(
    () =>
      filterMissions(missions, snapshot, {
        search,
        status,
        domain,
        difficulty,
        phaseId,
      }),
    [missions, snapshot, search, status, domain, difficulty, phaseId],
  )

  return (
    <>
      <PageHeading
        eyebrow="Learning · 100-day curriculum"
        title="Daily Missions"
        description="Explore all 100 scheduled learning missions, track practical tasks, and record your progress across the five roadmap phases."
        action={
          <Link
            to="/missions/calendar"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-white/[0.1] px-4 text-[10px] font-medium text-slate-200 transition hover:bg-white/[0.04]"
          >
            <CalendarDays size={14} className="text-cyan" />
            Calendar view
          </Link>
        }
      />

      <section className="mb-5 grid gap-4 rounded-2xl border border-white/[0.07] bg-card p-5 sm:grid-cols-[1fr_260px] sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Target size={15} className="text-primary" />
            <h2 className="text-[12px] font-semibold text-slate-100">
              Curriculum progress
            </h2>
          </div>
          <p className="mt-1.5 text-[10px] text-muted-foreground">
            {summary.completed} completed · {summary.inProgress} in progress ·{' '}
            {summary.available} available · {summary.skipped} skipped
          </p>
          <p className="mt-1 text-[9px] text-slate-500">
            {summary.authored} detailed missions across {summary.total} scheduled
            weekday slots
          </p>
        </div>
        <ProgressBar
          label="100-day curriculum completion"
          value={summary.completionPercent}
          detail={`${summary.completed} / ${summary.total} · ${summary.completionPercent}%`}
        />
      </section>

      <section className="mb-4 rounded-xl border border-white/[0.07] bg-card p-4">
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_repeat(4,minmax(140px,0.65fr))]">
          <label className="relative block">
            <span className="sr-only">Search missions</span>
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Search title, objective, tool..."
              className="h-10 w-full rounded-lg border border-white/[0.09] bg-[#0d1422] pl-9 pr-3 text-[10px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan/40"
            />
          </label>
          <label>
            <span className="sr-only">Filter by status</span>
            <select
              value={status}
              onChange={(event) => {
                const selected = statusOptions.find(
                  (option) => option.value === event.currentTarget.value,
                )
                setStatus(selected?.value ?? 'all')
              }}
              className={selectClass}
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by domain</span>
            <select
              value={domain}
              onChange={(event) => setDomain(event.currentTarget.value)}
              className={selectClass}
            >
              <option value="all">All domains</option>
              {cybersecurityDomains.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by difficulty</span>
            <select
              value={difficulty}
              onChange={(event) => {
                const selected = difficultyOptions.find(
                  (option) => option.value === event.currentTarget.value,
                )
                setDifficulty(selected?.value ?? 'all')
              }}
              className={selectClass}
            >
              {difficultyOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by phase</span>
            <select
              value={phaseId}
              onChange={(event) => setPhaseId(event.currentTarget.value)}
              className={selectClass}
            >
              <option value="all">All phases</option>
              {phases.map((phase) => (
                <option key={phase.id} value={phase.id}>
                  {phase.month} · {phase.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
          <p className="text-[9px] text-muted-foreground" aria-live="polite">
            Showing {filteredMissions.length} of {missions.length} missions
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setStatus('all')
              setDomain('all')
              setDifficulty('all')
              setPhaseId('all')
            }}
            className="text-[9px] font-medium text-cyan hover:text-cyan/80"
          >
            Clear filters
          </button>
        </div>
      </section>

      {filteredMissions.length > 0 ? (
        <section className="grid gap-3 xl:grid-cols-2">
          {filteredMissions.map((mission) => {
            const userState = snapshot.missionStates[mission.id]
            const phase = service.getPhase(mission.phaseId)
            const taskProgress =
              mission.practicalTasks.length > 0
                ? Math.round(
                    (userState.completedTaskIds.length /
                      mission.practicalTasks.length) *
                      100,
                  )
                : 0

            return (
              <Link
                key={mission.id}
                to={`/missions/${mission.id}`}
                className="group rounded-xl border border-white/[0.07] bg-card p-4 transition hover:border-cyan/20 hover:bg-[#142033] sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-white/[0.08] px-2 py-1 text-[9px] font-semibold tracking-wide text-slate-400">
                      DAY {String(mission.dayNumber).padStart(2, '0')}
                    </span>
                    <span className="text-[9px] text-slate-500">
                      {phase?.month} {phase?.year}
                    </span>
                  </div>
                  <MissionStatusBadge status={userState.status} />
                </div>
                <h2 className="mt-3 text-[13px] font-semibold leading-5 text-slate-100 group-hover:text-white">
                  {mission.title}
                </h2>
                <p className="mt-1.5 line-clamp-2 text-[10px] leading-5 text-muted-foreground">
                  {mission.objective}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[9px] text-slate-400">
                  <span>{mission.domain}</span>
                  <span className="size-1 rounded-full bg-slate-700" />
                  <span>{mission.difficulty}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock3 size={10} />
                    {mission.estimatedDurationMinutes} min
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-4 border-t border-white/[0.06] pt-3">
                  <div className="min-w-0 flex-1">
                    <ProgressBar
                      label="Task checklist"
                      value={taskProgress}
                      detail={`${userState.completedTaskIds.length} / ${mission.practicalTasks.length} tasks`}
                    />
                  </div>
                  <ChevronRight
                    size={15}
                    className="shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-cyan"
                  />
                </div>
              </Link>
            )
          })}
        </section>
      ) : (
        <section className="flex min-h-56 flex-col items-center justify-center rounded-xl border border-white/[0.07] bg-card px-6 text-center">
          <Search size={20} className="mb-3 text-slate-500" />
          <h2 className="text-[12px] font-semibold text-slate-200">
            No missions match these filters
          </h2>
          <p className="mt-1.5 max-w-sm text-[10px] leading-5 text-muted-foreground">
            Try a different search or clear a filter. The remaining scheduled
            days are part of the complete curriculum; adjust your filters to
            view other phase content.
          </p>
        </section>
      )}
    </>
  )
}
