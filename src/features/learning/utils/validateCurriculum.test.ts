import { describe, expect, it } from 'vitest'
import { developmentMissions } from '@/features/learning/data/developmentMissions'
import { learningPhases } from '@/features/learning/data/learningPhases'
import { curriculumSlots } from '@/features/learning/utils/schedule'
import { validateCurriculum } from '@/features/learning/utils/validateCurriculum'

describe('curriculum validation', () => {
  it('accepts the complete curriculum', () => {
    expect(
      validateCurriculum(learningPhases, developmentMissions, curriculumSlots),
    ).toEqual([])
  })

  it('reports missing mission content and handles empty data', () => {
    const missionsWithoutFirstDay = developmentMissions.slice(1)
    const errors = validateCurriculum(
      learningPhases,
      missionsWithoutFirstDay,
      curriculumSlots,
    )

    expect(errors).toContain('Expected 100 detailed missions; found 99.')
    expect(errors).toContain('Schedule day 1 has no mission content.')
    expect(validateCurriculum([], [], [])).toContain(
      'Expected 100 schedule slots; found 0.',
    )
  })

  it('reports duplicate task identifiers', () => {
    const missions = structuredClone(developmentMissions)
    missions[1].practicalTasks[0].id = missions[0].practicalTasks[0].id

    expect(
      validateCurriculum(learningPhases, missions, curriculumSlots),
    ).toContain(`Duplicate task ID "${missions[0].practicalTasks[0].id}".`)
  })

  it('rejects invalid, weekend, and phase-mismatched schedule dates', () => {
    const invalidDateSlots = structuredClone(curriculumSlots)
    invalidDateSlots[0].scheduledDate = '2026-02-31'
    expect(
      validateCurriculum(learningPhases, developmentMissions, invalidDateSlots),
    ).toContain('Invalid schedule date "2026-02-31".')

    const weekendSlots = structuredClone(curriculumSlots)
    weekendSlots[0].scheduledDate = '2026-12-05'
    expect(
      validateCurriculum(learningPhases, developmentMissions, weekendSlots),
    ).toContain('Schedule date "2026-12-05" is not a weekday.')

    const wrongMonthSlots = structuredClone(curriculumSlots)
    wrongMonthSlots[0].scheduledDate = '2027-01-04'
    expect(
      validateCurriculum(learningPhases, developmentMissions, wrongMonthSlots),
    ).toContain(
      'Schedule date "2027-01-04" does not belong to phase "linux-foundations".',
    )
  })

  it('rejects zero-duration missions', () => {
    const missions = structuredClone(developmentMissions)
    missions[0].estimatedDurationMinutes = 0

    expect(
      validateCurriculum(learningPhases, missions, curriculumSlots),
    ).toContain(`${missions[0].id}: invalid estimated duration.`)
  })
})
