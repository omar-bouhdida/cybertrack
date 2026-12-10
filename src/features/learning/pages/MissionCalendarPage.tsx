import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeading } from '@/components/ui/PageHeading'
import { MissionStatusBadge } from '@/features/learning/components/MissionStatusBadge'
import { LearningServiceStatus } from '@/features/learning/components/LearningServiceStatus'
import { useLearningService } from '@/features/learning/hooks/useLearningService'
import type {
  CurriculumSlot,
  LearningService,
  LearningServiceSnapshot,
  MissionStatus,
} from '@/features/learning/types'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const calendarStatuses: MissionStatus[] = [
  'available',
  'in_progress',
  'completed',
  'skipped',
]

function getDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function buildCalendarDates(year: number, monthIndex: number): Date[] {
  const firstDay = new Date(year, monthIndex, 1)
  const mondayOffset = (firstDay.getDay() + 6) % 7
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const cellCount = Math.ceil((mondayOffset + daysInMonth) / 7) * 7
  const gridStart = new Date(year, monthIndex, 1 - mondayOffset)

  return Array.from({ length: cellCount }, (_, index) => {
    const date = new Date(gridStart)
    date.setDate(gridStart.getDate() + index)
    return date
  })
}

function slotForDate(
  slotsByDate: Map<string, CurriculumSlot>,
  date: Date,
): CurriculumSlot | undefined {
  return slotsByDate.get(getDateKey(date))
}

function statusColor(status: MissionStatus): string {
  switch (status) {
    case 'available':
      return 'border-blue/20 bg-blue/[0.08] text-blue'
    case 'in_progress':
      return 'border-cyan/20 bg-cyan/[0.08] text-cyan'
    case 'completed':
      return 'border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300'
    case 'skipped':
      return 'border-white/[0.1] bg-white/[0.04] text-slate-400'
  }
}

export function MissionCalendarPage() {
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
      <MissionCalendarContent
        snapshot={learning.snapshot}
        service={learning.service}
      />
    </>
  )
}

function MissionCalendarContent({
  snapshot,
  service,
}: {
  snapshot: LearningServiceSnapshot
  service: LearningService
}) {
  const phases = service.getPhases()
  const slots = service.getCurriculumSlots()
  const [selectedPhaseId, setSelectedPhaseId] = useState(phases[0]?.id ?? '')
  const phaseIndex = phases.findIndex((phase) => phase.id === selectedPhaseId)
  const phase = phases[phaseIndex] ?? phases[0]
  const monthIndex = new Date(`${phase.month} 1, ${phase.year}`).getMonth()
  const calendarDates = buildCalendarDates(phase.year, monthIndex)
  const slotsByDate = new Map(
    slots.map((slot) => [slot.scheduledDate, slot]),
  )
  const phaseSlots = slots.filter((slot) => slot.phaseId === phase.id)
  const authoredSlots = phaseSlots.filter((slot) => slot.missionId !== null)
  const completedInPhase = authoredSlots.filter(
    (slot) =>
      slot.missionId &&
      snapshot.missionStates[slot.missionId]?.status === 'completed',
  ).length
  const todayKey = getDateKey(new Date())

  function movePhase(offset: number) {
    const nextPhase = phases[phaseIndex + offset]
    if (nextPhase) setSelectedPhaseId(nextPhase.id)
  }

  return (
    <>
      <PageHeading
        eyebrow="Learning · calendar"
        title="Mission Calendar"
        description="Browse all 100 scheduled missions across the five roadmap months and open any mission to review its learning plan."
        action={
          <Link
            to="/missions"
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-white/[0.1] px-3 text-[10px] font-medium text-slate-300 transition hover:bg-white/[0.04]"
          >
            <ArrowLeft size={13} /> Mission list
          </Link>
        }
      />

      <section className="mb-4 flex flex-col gap-4 rounded-xl border border-white/[0.07] bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg border border-cyan/15 bg-cyan/[0.07] text-cyan">
            <CalendarDays size={16} />
          </span>
          <div>
            <p className="text-[12px] font-semibold text-slate-100">
              {phase.month} {phase.year}
            </p>
            <p className="mt-1 text-[9px] text-muted-foreground">
              {completedInPhase} completed · {authoredSlots.length} missions scheduled
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous phase month"
            onClick={() => movePhase(-1)}
            disabled={phaseIndex <= 0}
            className="flex size-9 items-center justify-center rounded-lg border border-white/[0.08] text-slate-300 transition hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft size={15} />
          </button>
          <label>
            <span className="sr-only">Calendar month</span>
            <select
              value={phase.id}
              onChange={(event) => setSelectedPhaseId(event.currentTarget.value)}
              className="h-9 max-w-[230px] rounded-lg border border-white/[0.08] bg-[#0d1422] px-3 text-[10px] text-slate-200 outline-none focus:border-cyan/40"
            >
              {phases.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.month} {item.year} · {item.title}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            aria-label="Next phase month"
            onClick={() => movePhase(1)}
            disabled={phaseIndex >= phases.length - 1}
            className="flex size-9 items-center justify-center rounded-lg border border-white/[0.08] text-slate-300 transition hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-white/[0.07] bg-card">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/[0.06] px-4 py-3">
          <span className="text-[9px] font-medium uppercase tracking-[0.12em] text-slate-500">
            Legend
          </span>
          {calendarStatuses.map((status) => (
            <span
              key={status}
              className={`rounded-full border px-2 py-1 text-[8px] ${statusColor(status)}`}
            >
              {status.replace('_', ' ')}
            </span>
          ))}
        </div>

        <div className="overflow-x-auto p-3 sm:p-4">
          <div className="min-w-[700px]">
            <div className="mb-2 grid grid-cols-7">
              {weekdays.map((day) => (
                <div
                  key={day}
                  className="px-2 py-2 text-center text-[9px] font-medium uppercase tracking-wider text-slate-500"
                >
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {calendarDates.map((date) => {
                const isCurrentMonth = date.getMonth() === monthIndex
                const dateKey = getDateKey(date)
                const slot = isCurrentMonth
                  ? slotForDate(slotsByDate, date)
                  : undefined
                const mission = slot?.missionId
                  ? service.getMission(slot.missionId)
                  : undefined
                const missionState = mission
                  ? snapshot.missionStates[mission.id]
                  : undefined
                const className = `min-h-[104px] rounded-lg border p-2 ${
                  isCurrentMonth
                    ? 'border-white/[0.07] bg-[#0d1422]/80'
                    : 'border-transparent bg-transparent opacity-35'
                } ${dateKey === todayKey ? 'ring-1 ring-cyan/35' : ''}`

                return (
                  <div key={dateKey} className={className}>
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[10px] ${
                          isCurrentMonth ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {date.getDate()}
                      </span>
                      {slot && (
                        <span className="text-[8px] font-semibold tracking-wide text-slate-500">
                          DAY {String(slot.dayNumber).padStart(2, '0')}
                        </span>
                      )}
                    </div>
                    {slot && mission && missionState ? (
                      <Link
                        to={`/missions/${mission.id}`}
                        className="mt-2 block rounded-md border border-white/[0.06] bg-white/[0.025] p-1.5 hover:border-cyan/20 hover:bg-cyan/[0.04]"
                      >
                        <p className="line-clamp-2 text-[9px] font-medium leading-3.5 text-slate-200">
                          {mission.title}
                        </p>
                        <span className="mt-1.5 block">
                          <MissionStatusBadge status={missionState.status} />
                        </span>
                      </Link>
                    ) : slot ? (
                      <div className="mt-2 rounded-md border border-dashed border-white/[0.08] p-1.5">
                        <p className="text-[8px] leading-3.5 text-slate-500">
                          Mission content unavailable
                        </p>
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      <p className="mt-3 flex items-center justify-end gap-1.5 text-[9px] text-slate-500">
        Month slots follow the roadmap; weekends are not scheduled.
        <ArrowRight size={11} />
      </p>
    </>
  )
}
