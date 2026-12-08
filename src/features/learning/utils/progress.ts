import { learningPhases } from '@/features/learning/data/learningPhases'
import { developmentMissions } from '@/features/learning/data/developmentMissions'
import type {
  LearningServiceSnapshot,
  MissionProgressSummary,
  PhaseProgress,
} from '@/features/learning/types'

export const TOTAL_LEARNING_DAYS = learningPhases.reduce(
  (total, phase) => total + phase.scheduledMissionCount,
  0,
)

export function calculateMissionProgress(
  snapshot: LearningServiceSnapshot,
): MissionProgressSummary {
  const states = developmentMissions.map(
    (mission) => snapshot.missionStates[mission.id],
  )
  const completed = states.filter((state) => state.status === 'completed').length
  const inProgress = states.filter(
    (state) => state.status === 'in_progress',
  ).length
  const available = states.filter((state) => state.status === 'available').length
  const skipped = states.filter((state) => state.status === 'skipped').length
  const authored = developmentMissions.length

  return {
    total: TOTAL_LEARNING_DAYS,
    authored,
    completed,
    inProgress,
    available,
    skipped,
    unwritten: TOTAL_LEARNING_DAYS - authored,
    completionPercent:
      TOTAL_LEARNING_DAYS === 0
        ? 0
        : Math.round((completed / TOTAL_LEARNING_DAYS) * 100),
  }
}

export function calculatePhaseProgress(
  snapshot: LearningServiceSnapshot,
): PhaseProgress[] {
  return learningPhases.map((phase) => {
    const phaseMissions = developmentMissions.filter(
      (mission) => mission.phaseId === phase.id,
    )
    const completed = phaseMissions.filter(
      (mission) =>
        snapshot.missionStates[mission.id]?.status === 'completed',
    ).length
    const inProgress = phaseMissions.filter(
      (mission) =>
        snapshot.missionStates[mission.id]?.status === 'in_progress',
    ).length
    const completedInPhase = Math.min(completed, phase.scheduledMissionCount)
    const completionPercent = Math.round(
      (completedInPhase / phase.scheduledMissionCount) * 100,
    )

    return {
      phaseId: phase.id,
      completed: completedInPhase,
      inProgress,
      completionPercent,
    }
  })
}
