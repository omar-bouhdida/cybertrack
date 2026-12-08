import { learningPhases } from '@/features/learning/data/learningPhases'
import { developmentMissions } from '@/features/learning/data/developmentMissions'
import type { CurriculumSlot } from '@/features/learning/types'

function toDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getWeekdays(year: number, monthIndex: number, count: number): Date[] {
  const dates: Date[] = []
  const date = new Date(year, monthIndex, 1)

  while (date.getMonth() === monthIndex && dates.length < count) {
    const weekday = date.getDay()
    if (weekday !== 0 && weekday !== 6) dates.push(new Date(date))
    date.setDate(date.getDate() + 1)
  }

  if (dates.length !== count) {
    throw new Error(
      `Could not schedule ${count} weekday learning slots for ${year}-${monthIndex + 1}.`,
    )
  }

  return dates
}

export const curriculumSlots: CurriculumSlot[] = learningPhases.flatMap(
  (phase) => {
    const monthIndex = new Date(`${phase.month} 1, ${phase.year}`).getMonth()
    const weekdays = getWeekdays(
      phase.year,
      monthIndex,
      phase.scheduledMissionCount,
    )
    const firstDayNumber =
      (phase.order - 1) * phase.scheduledMissionCount + 1

    return weekdays.map((date, offset) => {
      const dayNumber = firstDayNumber + offset
      const mission = developmentMissions.find(
        (candidate) => candidate.dayNumber === dayNumber,
      )

      return {
        dayNumber,
        scheduledDate: toDateKey(date),
        phaseId: phase.id,
        missionId: mission?.id ?? null,
      }
    })
  },
)
