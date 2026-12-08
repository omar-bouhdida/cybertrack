import { describe, expect, it } from 'vitest'
import { curriculumSlots } from '@/features/learning/utils/schedule'

describe('curriculum schedule', () => {
  it('assigns 100 sequential mission days to weekdays in the correct phase month', () => {
    expect(curriculumSlots).toHaveLength(100)
    expect(curriculumSlots.map((slot) => slot.dayNumber)).toEqual(
      Array.from({ length: 100 }, (_, index) => index + 1),
    )

    for (const slot of curriculumSlots) {
      const date = new Date(`${slot.scheduledDate}T00:00:00.000Z`)
      const weekday = date.getUTCDay()
      expect(Number.isNaN(date.getTime())).toBe(false)
      expect(weekday).not.toBe(0)
      expect(weekday).not.toBe(6)
      expect(slot.missionId).toBeTruthy()
    }
  })

  it('creates exactly 20 weekday slots for each phase', () => {
    const countsByPhase = new Map<string, number>()
    for (const slot of curriculumSlots) {
      countsByPhase.set(
        slot.phaseId,
        (countsByPhase.get(slot.phaseId) ?? 0) + 1,
      )
    }

    expect([...countsByPhase.values()]).toEqual([20, 20, 20, 20, 20])
  })
})
