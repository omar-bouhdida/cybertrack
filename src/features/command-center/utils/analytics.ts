import { learningDomains } from '@/features/command-center/types'
import type {
  ActivityEntry,
  CommandCenterState,
  CompletedMission,
  LearningDomain,
  StudySession,
} from '@/features/command-center/types'

export interface WeeklyLearningPoint {
  day: string
  date: string
  hours: number
  missions: number
}

export interface DomainProgressPoint {
  domain: LearningDomain
  completed: number
  inProgress: number
}

function localDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function sevenDayWindow(now: Date): Date[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now)
    date.setHours(0, 0, 0, 0)
    date.setDate(now.getDate() - 6 + index)
    return date
  })
}

export function buildWeeklyLearningData(
  sessions: StudySession[],
  completedMissions: CompletedMission[],
  now = new Date(),
): WeeklyLearningPoint[] {
  const days = sevenDayWindow(now)
  return days.map((date) => {
    const key = localDateKey(date)
    const daySessions = sessions.filter(
      (session) => localDateKey(new Date(session.studiedAt)) === key,
    )
    const dayMissions = completedMissions.filter(
      (mission) => localDateKey(new Date(mission.completedAt)) === key,
    )

    return {
      day: new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date),
      date: key,
      hours:
        Math.round(
          (daySessions.reduce(
            (total, session) => total + session.durationMinutes,
            0,
          ) /
            60) *
            10,
        ) / 10,
      missions: dayMissions.length,
    }
  })
}

export function buildDomainProgressData(
  state: CommandCenterState,
  activeMissionDomain: LearningDomain,
): DomainProgressPoint[] {
  return learningDomains.map((domain) => ({
    domain,
    completed: state.completedMissions.filter(
      (mission) => mission.domain === domain,
    ).length,
    inProgress:
      domain === activeMissionDomain && state.missionStatus === 'in_progress'
        ? 1
        : 0,
  }))
}

export function buildRecentActivity(
  entries: ActivityEntry[],
): ActivityEntry[] {
  return [...entries].sort(
    (first, second) =>
      new Date(second.occurredAt).getTime() -
      new Date(first.occurredAt).getTime(),
  )
}
