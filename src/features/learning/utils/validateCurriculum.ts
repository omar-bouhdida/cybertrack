import type {
  CurriculumSlot,
  LearningMission,
  LearningPhase,
} from '@/features/learning/types'

export function validateCurriculum(
  phases: LearningPhase[],
  missions: LearningMission[],
  slots: CurriculumSlot[],
): string[] {
  const errors: string[] = []
  const phaseById = new Map(phases.map((phase) => [phase.id, phase]))
  const missionById = new Map<string, LearningMission>()
  const missionByDay = new Map<number, LearningMission>()
  const taskIds = new Set<string>()
  const taskTitleIds = new Set<string>()
  const expectedMissionDays = new Set(
    slots.map((slot) => slot.dayNumber),
  )
  const scheduledDates = new Set<string>()

  if (slots.length !== 100) {
    errors.push(`Expected 100 schedule slots; found ${slots.length}.`)
  }

  for (const phase of phases) {
    const phaseSlots = slots.filter((slot) => slot.phaseId === phase.id)
    if (phaseSlots.length !== phase.scheduledMissionCount) {
      errors.push(
        `${phase.id}: expected ${phase.scheduledMissionCount} slots; found ${phaseSlots.length}.`,
      )
    }
    const phaseMissions = missions.filter(
      (mission) => mission.phaseId === phase.id,
    )
    if (phaseMissions.length !== phase.scheduledMissionCount) {
      errors.push(
        `${phase.id}: expected ${phase.scheduledMissionCount} detailed missions; found ${phaseMissions.length}.`,
      )
    }
  }

  for (const mission of missions) {
    if (missionById.has(mission.id)) {
      errors.push(`Duplicate mission ID "${mission.id}".`)
    } else {
      missionById.set(mission.id, mission)
    }
    if (missionByDay.has(mission.dayNumber)) {
      errors.push(`Duplicate mission day ${mission.dayNumber}.`)
    } else {
      missionByDay.set(mission.dayNumber, mission)
    }

    if (!mission.title.trim()) errors.push(`${mission.id}: missing title.`)
    if (!mission.objective.trim()) errors.push(`${mission.id}: missing objective.`)
    if (mission.practicalTasks.length < 3) {
      errors.push(`${mission.id}: needs at least three practical tasks.`)
    }
    if (mission.deliverables.length === 0) {
      errors.push(`${mission.id}: missing deliverables.`)
    }
    if (mission.securityConcepts.length < 2) {
      errors.push(`${mission.id}: missing security concepts.`)
    }
    if (mission.prerequisites.length === 0) {
      errors.push(`${mission.id}: missing prerequisite declaration.`)
    }
    if (mission.tools.length === 0) errors.push(`${mission.id}: missing tools.`)
    if (mission.instructions.length < 3) {
      errors.push(`${mission.id}: needs at least three practical instructions.`)
    }
    if (mission.validationSteps.length < 2) {
      errors.push(`${mission.id}: needs at least two validation steps.`)
    }
    if (mission.expectedResults.length < 2) {
      errors.push(`${mission.id}: missing expected results.`)
    }
    if (mission.documentationRequirements.length < 2) {
      errors.push(`${mission.id}: missing documentation requirements.`)
    }
    if (mission.resourceLinks.length < 1) {
      errors.push(`${mission.id}: missing learning resources.`)
    }
    if (!Number.isInteger(mission.estimatedDurationMinutes) || mission.estimatedDurationMinutes <= 0) {
      errors.push(`${mission.id}: invalid estimated duration.`)
    }

    const phase = phaseById.get(mission.phaseId)
    if (!phase) {
      errors.push(`${mission.id}: invalid phase "${mission.phaseId}".`)
    } else {
      const expectedOrder = Math.floor((mission.dayNumber - 1) / 20) + 1
      if (phase.order !== expectedOrder) {
        errors.push(`${mission.id}: phase does not match scheduled month/day range.`)
      }
    }

    for (const task of mission.practicalTasks) {
      if (!task.title.trim()) errors.push(`${mission.id}: task has an empty title.`)
      if (taskIds.has(task.id)) {
        errors.push(`Duplicate task ID "${task.id}".`)
      }
      taskIds.add(task.id)
      const taskTitleId = `${mission.id}:${task.title.trim().toLowerCase()}`
      if (taskTitleIds.has(taskTitleId)) {
        errors.push(`${mission.id}: duplicate task "${task.title}".`)
      }
      taskTitleIds.add(taskTitleId)
    }
    for (const resource of mission.resourceLinks) {
      try {
        const url = new URL(resource.url)
        if (!['http:', 'https:'].includes(url.protocol)) {
          errors.push(`${mission.id}: unsupported resource URL "${resource.url}".`)
        }
      } catch {
        errors.push(`${mission.id}: invalid resource URL "${resource.url}".`)
      }
    }
  }

  if (missions.length !== 100) {
    errors.push(`Expected 100 detailed missions; found ${missions.length}.`)
  }

  for (const dayNumber of expectedMissionDays) {
    if (!missionByDay.has(dayNumber)) {
      errors.push(`Schedule day ${dayNumber} has no mission content.`)
    }
  }
  for (const dayNumber of missionByDay.keys()) {
    if (!expectedMissionDays.has(dayNumber)) {
      errors.push(`Mission day ${dayNumber} has no schedule assignment.`)
    }
  }

  const scheduledMissionIds = new Set<string>()
  for (const slot of slots) {
    if (scheduledDates.has(slot.scheduledDate)) {
      errors.push(`Duplicate schedule date "${slot.scheduledDate}".`)
    }
    scheduledDates.add(slot.scheduledDate)

    const scheduledDate = new Date(`${slot.scheduledDate}T00:00:00.000Z`)
    const isValidDate =
      /^\d{4}-\d{2}-\d{2}$/.test(slot.scheduledDate) &&
      !Number.isNaN(scheduledDate.getTime()) &&
      scheduledDate.toISOString().slice(0, 10) === slot.scheduledDate
    if (!isValidDate) {
      errors.push(`Invalid schedule date "${slot.scheduledDate}".`)
    } else {
      const weekday = scheduledDate.getUTCDay()
      if (weekday === 0 || weekday === 6) {
        errors.push(`Schedule date "${slot.scheduledDate}" is not a weekday.`)
      }

      const phase = phaseById.get(slot.phaseId)
      if (phase) {
        const phaseMonth = new Date(`${phase.month} 1, ${phase.year}`).getMonth()
        if (
          scheduledDate.getUTCFullYear() !== phase.year ||
          scheduledDate.getUTCMonth() !== phaseMonth
        ) {
          errors.push(
            `Schedule date "${slot.scheduledDate}" does not belong to phase "${phase.id}".`,
          )
        }
      }
    }

    const mission = missionByDay.get(slot.dayNumber)
    if (!mission) continue
    if (slot.phaseId !== mission.phaseId) {
      errors.push(`Day ${slot.dayNumber}: schedule and mission phases differ.`)
    }
    if (slot.missionId !== mission.id) {
      errors.push(`Day ${slot.dayNumber}: schedule mission ID is missing or incorrect.`)
    }
    if (scheduledMissionIds.has(mission.id)) {
      errors.push(`${mission.id}: assigned to multiple schedule slots.`)
    }
    scheduledMissionIds.add(mission.id)
  }

  if (scheduledMissionIds.size !== missions.length) {
    errors.push('Not every detailed mission has exactly one schedule assignment.')
  }

  return errors
}
