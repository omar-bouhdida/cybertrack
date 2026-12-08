import { developmentMissions } from '@/features/learning/data/developmentMissions'
import { getPhaseById, learningPhases } from '@/features/learning/data/learningPhases'
import { curriculumSlots } from '@/features/learning/utils/schedule'
import type {
  LearningMission,
  LearningService,
  LearningServiceSnapshot,
  MissionUserState,
  ServiceResult,
} from '@/features/learning/types'

const missionById = new Map(
  developmentMissions.map((mission) => [mission.id, mission]),
)

function createInitialSnapshot(): LearningServiceSnapshot {
  return {
    missionStates: Object.fromEntries(
      developmentMissions.map((mission) => [
        mission.id,
        {
          status: 'available',
          completedTaskIds: [],
          elapsedSeconds: 0,
          timerStartedAt: null,
          personalNotes: '',
          evidenceLinks: [],
        } satisfies MissionUserState,
      ]),
    ),
  }
}

let snapshot = createInitialSnapshot()
const listeners = new Set<() => void>()

function success(): ServiceResult {
  return { success: true }
}

function failure(error: string): ServiceResult {
  return { success: false, error }
}

function findMission(missionId: string): LearningMission | undefined {
  return missionById.get(missionId)
}

function findMissionState(
  missionId: string,
): MissionUserState | undefined {
  return snapshot.missionStates[missionId]
}

function notify(): void {
  listeners.forEach((listener) => listener())
}

function updateMissionState(
  missionId: string,
  update: (mission: LearningMission, state: MissionUserState) => MissionUserState,
): ServiceResult {
  const mission = findMission(missionId)
  const currentState = findMissionState(missionId)
  if (!mission || !currentState) {
    return failure('This mission has not been authored yet.')
  }

  const nextState = update(mission, currentState)
  if (nextState === currentState) return success()

  snapshot = {
    ...snapshot,
    missionStates: {
      ...snapshot.missionStates,
      [missionId]: nextState,
    },
  }
  notify()
  return success()
}

function freezeTimer(state: MissionUserState, now: number): MissionUserState {
  if (state.timerStartedAt === null) return state
  const elapsed = Math.max(0, Math.floor((now - state.timerStartedAt) / 1000))
  return {
    ...state,
    elapsedSeconds: state.elapsedSeconds + elapsed,
    timerStartedAt: null,
  }
}

function isValidExternalUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

export const developmentLearningService: LearningService = {
  getSnapshot: () => snapshot,

  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  getPhases: () => learningPhases,

  getPhase: (phaseId) => getPhaseById(phaseId),

  getMissions: () => developmentMissions,

  getMission: (missionId) => findMission(missionId),

  getCurriculumSlots: () => curriculumSlots,

  startMission(missionId) {
    const state = findMissionState(missionId)
    if (state?.status === 'completed') {
      return failure('Completed missions cannot be started again.')
    }
    if (state?.status === 'skipped') {
      return failure('Restore this mission before starting it.')
    }
    return updateMissionState(missionId, (_mission, state) => {
      return {
        ...state,
        status: 'in_progress',
      }
    })
  },

  skipMission(missionId) {
    const state = findMissionState(missionId)
    if (state?.status === 'completed') {
      return failure('Completed missions cannot be skipped.')
    }
    return updateMissionState(missionId, (_mission, state) => {
      if (state.status === 'skipped') return state
      return {
        ...freezeTimer(state, Date.now()),
        status: 'skipped',
      }
    })
  },

  restoreMission(missionId) {
    return updateMissionState(missionId, (_mission, state) => {
      if (state.status !== 'skipped') return state
      return {
        ...state,
        status: 'available',
      }
    })
  },

  toggleTask(missionId, taskId) {
    const mission = findMission(missionId)
    const state = findMissionState(missionId)
    if (!mission || !state) {
      return failure('This mission has not been authored yet.')
    }
    if (state.status === 'completed' || state.status === 'skipped') {
      return failure('Restore this mission before changing its tasks.')
    }
    if (!mission.practicalTasks.some((task) => task.id === taskId)) {
      return failure('That task does not belong to this mission.')
    }
    return updateMissionState(missionId, (_mission, state) => {
      const completedTaskIds = state.completedTaskIds.includes(taskId)
        ? state.completedTaskIds.filter((completedId) => completedId !== taskId)
        : [...state.completedTaskIds, taskId]
      return {
        ...state,
        status: 'in_progress',
        completedTaskIds,
      }
    })
  },

  completeMission(missionId) {
    const mission = findMission(missionId)
    const state = findMissionState(missionId)
    if (!mission || !state) {
      return failure('This mission has not been authored yet.')
    }
    if (state.status === 'completed') return success()
    if (state.status === 'skipped') {
      return failure('Restore this mission before completing it.')
    }
    const allTasksComplete = mission.practicalTasks.every((task) =>
      state.completedTaskIds.includes(task.id),
    )
    if (!allTasksComplete) {
      return failure('Complete every practical task before finishing this mission.')
    }
    return updateMissionState(missionId, (_mission, state) => {
      return {
        ...freezeTimer(state, Date.now()),
        status: 'completed',
      }
    })
  },

  setPersonalNotes(missionId, notes) {
    if (notes.length > 5000) {
      return failure('Mission notes must be 5,000 characters or fewer.')
    }
    return updateMissionState(missionId, (_mission, state) => ({
      ...state,
      personalNotes: notes,
    }))
  },

  startTimer(missionId) {
    const state = findMissionState(missionId)
    if (state?.status === 'completed' || state?.status === 'skipped') {
      return failure('Restore this mission before starting its timer.')
    }
    return updateMissionState(missionId, (_mission, state) => {
      if (state.timerStartedAt !== null) return state
      return {
        ...state,
        status: 'in_progress',
        timerStartedAt: Date.now(),
      }
    })
  },

  stopTimer(missionId) {
    return updateMissionState(missionId, (_mission, state) =>
      freezeTimer(state, Date.now()),
    )
  },

  resetTimer(missionId) {
    return updateMissionState(missionId, (_mission, state) => ({
      ...state,
      elapsedSeconds: 0,
      timerStartedAt: null,
    }))
  },

  addEvidenceLink(missionId, title, rawUrl) {
    const trimmedTitle = title.trim()
    const trimmedUrl = rawUrl.trim()
    if (!trimmedTitle) return failure('Evidence links need a title.')
    if (trimmedTitle.length > 120) {
      return failure('Evidence link titles must be 120 characters or fewer.')
    }
    if (!isValidExternalUrl(trimmedUrl)) {
      return failure('Enter a valid http or https URL.')
    }

    return updateMissionState(missionId, (_mission, state) => ({
      ...state,
      evidenceLinks: [
        ...state.evidenceLinks,
        {
          id: crypto.randomUUID(),
          title: trimmedTitle,
          url: trimmedUrl,
          addedAt: new Date().toISOString(),
        },
      ],
    }))
  },

  removeEvidenceLink(missionId, evidenceId) {
    return updateMissionState(missionId, (_mission, state) => ({
      ...state,
      evidenceLinks: state.evidenceLinks.filter(
        (evidence) => evidence.id !== evidenceId,
      ),
    }))
  },
}

export function getElapsedMissionSeconds(
  state: MissionUserState,
  now = Date.now(),
): number {
  if (state.timerStartedAt === null) return state.elapsedSeconds
  return (
    state.elapsedSeconds +
    Math.max(0, Math.floor((now - state.timerStartedAt) / 1000))
  )
}
