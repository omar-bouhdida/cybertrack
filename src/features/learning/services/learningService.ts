import { getPhaseById, learningPhases } from '@/features/learning/data/learningPhases'
import { developmentMissions } from '@/features/learning/data/developmentMissions'
import { curriculumSlots } from '@/features/learning/utils/schedule'
import type {
  LearningMission,
  LearningService,
  LearningServiceLifecycle,
  LearningServiceSnapshot,
  LearningServiceView,
  MissionStatus,
  MissionUserState,
  ServiceResult,
} from '@/features/learning/types'
import {
  LearningRepositoryError,
  type DatabaseMissionStatus,
  type LearningRepository,
  type MissionProgressRecord,
  type MissionProgressWrite,
} from '@/features/learning/repositories/learningRepository'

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
          startedAt: null,
          completedAt: null,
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

function success(): ServiceResult {
  return { success: true }
}

function failure(error: string, code?: Extract<ServiceResult, { success: false }>['code']): ServiceResult {
  return code ? { success: false, error, code } : { success: false, error }
}

function databaseStatusToMissionStatus(
  status: DatabaseMissionStatus,
): MissionStatus {
  if (status === 'not_started') return 'available'
  if (status === 'needs_review') {
    throw new LearningRepositoryError(
      'This account has a mission marked needs_review, which the current learning UI does not support. No status was changed.',
      'database',
      'needs_review',
    )
  }
  return status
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

function defaultForRepositoryError(error: LearningRepositoryError): {
  code: Extract<ServiceResult, { success: false }>['code']
  connection: LearningServiceView['connection']
  message: string
} {
  if (error.kind === 'network') {
    return {
      code: 'network',
      connection: 'offline',
      message: error.message,
    }
  }
  if (error.kind === 'authentication') {
    return {
      code: 'authentication',
      connection: 'authentication_error',
      message: error.message,
    }
  }
  if (error.kind === 'aborted') {
    return {
      code: 'disposed',
      connection: 'online',
      message: error.message,
    }
  }
  if (error.databaseCode === 'needs_review') {
    return {
      code: 'unsupported_status',
      connection: 'online',
      message: error.message,
    }
  }
  return {
    code: error.kind === 'conflict' ? 'conflict' : 'database',
    connection: 'online',
    message: error.message,
  }
}

export function createLearningService(
  userId: string,
  repository: LearningRepository,
): LearningService {
  let snapshot = createInitialSnapshot()
  let lifecycle: LearningServiceLifecycle = 'loading'
  let connection: LearningServiceView['connection'] = 'online'
  let errorMessage: string | null = null
  let savingMissionIds: string[] = []
  let disposed = false
  let view: LearningServiceView = {
    snapshot,
    lifecycle,
    connection,
    error: errorMessage,
    savingMissionIds,
  }
  const listeners = new Set<() => void>()
  const requestController = new AbortController()
  const operationQueues = new Map<string, Promise<ServiceResult>>()
  let loadGeneration = 0

  function publish(): void {
    if (disposed) return
    view = {
      snapshot,
      lifecycle,
      connection,
      error: errorMessage,
      savingMissionIds,
    }
    listeners.forEach((listener) => listener())
  }

  function setSnapshot(next: LearningServiceSnapshot): void {
    snapshot = next
    publish()
  }

  function updateMissionState(
    missionId: string,
    update: (mission: LearningMission, state: MissionUserState) => MissionUserState,
  ): ServiceResult {
    const mission = missionById.get(missionId)
    const currentState = snapshot.missionStates[missionId]
    if (!mission || !currentState) {
      return failure('This mission has not been authored yet.', 'not_found')
    }

    const nextState = update(mission, currentState)
    if (nextState === currentState) return success()

    setSnapshot({
      ...snapshot,
      missionStates: {
        ...snapshot.missionStates,
        [missionId]: nextState,
      },
    })
    return success()
  }

  function applyProgressRecord(record: MissionProgressRecord): void {
    const currentState = snapshot.missionStates[record.missionId]
    if (!currentState) {
      throw new LearningRepositoryError(
        `Database mission ${record.missionId} is not present in the authored curriculum.`,
        'database',
      )
    }
    const status = databaseStatusToMissionStatus(record.status)
    snapshot = {
      ...snapshot,
      missionStates: {
        ...snapshot.missionStates,
        [record.missionId]: {
          ...currentState,
          status,
          startedAt: record.startedAt,
          completedAt: record.completedAt,
        },
      },
    }
  }

  function applyAbsentProgress(missionId: string): void {
    const currentState = snapshot.missionStates[missionId]
    if (!currentState) return
    snapshot = {
      ...snapshot,
      missionStates: {
        ...snapshot.missionStates,
        [missionId]: {
          ...currentState,
          status: 'available',
          startedAt: null,
          completedAt: null,
        },
      },
    }
  }

  function setRepositoryFailure(error: LearningRepositoryError): ServiceResult {
    const translated = defaultForRepositoryError(error)
    connection = translated.connection
    errorMessage = translated.message
    if (lifecycle === 'loading') lifecycle = 'error'
    publish()
    return failure(translated.message, translated.code)
  }

  async function loadProgress(): Promise<ServiceResult> {
    if (disposed) return failure('This learning service has been disposed.', 'disposed')
    const generation = ++loadGeneration
    lifecycle = 'loading'
    errorMessage = null
    publish()
    try {
      const records = await repository.fetchAllMissionProgress(
        developmentMissions.map((mission) => mission.id),
        requestController.signal,
      )
      if (disposed) return failure('This learning service has been disposed.', 'disposed')
      if (generation !== loadGeneration) {
        return failure('This progress request was superseded by a newer request.', 'stale')
      }

      const seenMissionIds = new Set<string>()
      const nextSnapshot = createInitialSnapshot()
      snapshot = {
        ...nextSnapshot,
        missionStates: Object.fromEntries(
          Object.entries(nextSnapshot.missionStates).map(([missionId, state]) => {
            const existing = snapshot.missionStates[missionId]
            return [
              missionId,
              {
                ...state,
                completedTaskIds: [...existing.completedTaskIds],
                elapsedSeconds: existing.elapsedSeconds,
                timerStartedAt: existing.timerStartedAt,
                personalNotes: existing.personalNotes,
                evidenceLinks: existing.evidenceLinks.map((item) => ({ ...item })),
              },
            ]
          }),
        ),
      }

      for (const record of records) {
        if (seenMissionIds.has(record.missionId)) {
          throw new LearningRepositoryError(
            `Supabase returned duplicate progress rows for mission ${record.missionId}.`,
            'database',
          )
        }
        seenMissionIds.add(record.missionId)
        applyProgressRecord(record)
      }

      lifecycle = 'ready'
      connection = 'online'
      errorMessage = null
      publish()
      return success()
    } catch (caught) {
      if (disposed) return failure('This learning service has been disposed.', 'disposed')
      if (generation !== loadGeneration) {
        return failure('This progress request was superseded by a newer request.', 'stale')
      }
      const error =
        caught instanceof LearningRepositoryError
          ? caught
          : new LearningRepositoryError(
              'Learning progress could not be loaded from the database.',
              'database',
            )
      return setRepositoryFailure(error)
    }
  }

  function serializeMissionOperation(
    missionId: string,
    operation: () => Promise<ServiceResult>,
  ): Promise<ServiceResult> {
    const previous = operationQueues.get(missionId) ?? Promise.resolve(success())
    const current = previous.then(operation, operation)
    operationQueues.set(missionId, current)
    return current.finally(() => {
      if (operationQueues.get(missionId) === current) {
        operationQueues.delete(missionId)
      }
    })
  }

  function markSaving(missionId: string, isSaving: boolean): void {
    savingMissionIds = isSaving
      ? [...new Set([...savingMissionIds, missionId])]
      : savingMissionIds.filter((id) => id !== missionId)
    publish()
  }

  function validateTransition(
    action: 'start' | 'skip' | 'restore' | 'complete',
    currentStatus: MissionStatus,
  ): { target: Exclude<DatabaseMissionStatus, 'needs_review'> | null; error?: ServiceResult } {
    if (action === 'start') {
      if (currentStatus === 'completed') {
        return {
          target: null,
          error: failure('Completed missions cannot be started again.', 'invalid_transition'),
        }
      }
      if (currentStatus === 'skipped') {
        return {
          target: null,
          error: failure('Restore this mission before starting it.', 'invalid_transition'),
        }
      }
      return { target: 'in_progress' }
    }
    if (action === 'skip') {
      if (currentStatus === 'completed') {
        return {
          target: null,
          error: failure('Completed missions cannot be skipped.', 'invalid_transition'),
        }
      }
      return { target: 'skipped' }
    }
    if (action === 'restore') {
      return currentStatus === 'skipped'
        ? { target: 'not_started' }
        : { target: null }
    }
    if (currentStatus === 'skipped') {
      return {
        target: null,
        error: failure('Restore this mission before completing it.', 'invalid_transition'),
      }
    }
    return { target: 'completed' }
  }

  async function refreshAfterAmbiguousWrite(
    missionId: string,
    target: Exclude<DatabaseMissionStatus, 'needs_review'>,
    expected: Pick<MissionProgressWrite, 'startedAt' | 'completedAt'>,
    originalError: LearningRepositoryError,
  ): Promise<ServiceResult> {
    try {
      const current = await repository.fetchMissionProgress(
        missionId,
        requestController.signal,
      )
      if (disposed) return failure('This learning service has been disposed.', 'disposed')
      if (current) {
        applyProgressRecord(current)
        const desiredWasSaved =
          current.status === target &&
          current.startedAt === expected.startedAt &&
          current.completedAt === expected.completedAt
        if (desiredWasSaved) {
          connection = 'online'
          errorMessage = null
          lifecycle = 'ready'
          publish()
          return success()
        }
      } else {
        applyAbsentProgress(missionId)
      }
    } catch {
      if (disposed) return failure('This learning service has been disposed.', 'disposed')
    }
    return setRepositoryFailure(originalError)
  }

  async function persistTransition(
    missionId: string,
    action: 'start' | 'skip' | 'restore' | 'complete',
  ): Promise<ServiceResult> {
    const mission = missionById.get(missionId)
    if (!mission) return failure('This mission has not been authored yet.', 'not_found')
    if (disposed) return failure('This learning service has been disposed.', 'disposed')
    if (lifecycle !== 'ready') {
      return failure(
        'Learning progress is not ready. Retry loading before changing mission status.',
        'database',
      )
    }

    return serializeMissionOperation(missionId, async () => {
      if (disposed) return failure('This learning service has been disposed.', 'disposed')
      markSaving(missionId, true)
      try {
        let current = await repository.fetchMissionProgress(
          missionId,
          requestController.signal,
        )
        if (disposed) return failure('This learning service has been disposed.', 'disposed')

        for (let attempt = 0; attempt < 3; attempt += 1) {
          const currentStatus = current
            ? databaseStatusToMissionStatus(current.status)
            : 'available'
          const transition = validateTransition(action, currentStatus)
          if (transition.error) {
            if (current) applyProgressRecord(current)
            else applyAbsentProgress(missionId)
            publish()
            return transition.error
          }
          if (transition.target === null) {
            if (current) applyProgressRecord(current)
            else applyAbsentProgress(missionId)
            publish()
            return success()
          }
          if (current && transition.target === current.status) {
            applyProgressRecord(current)
            publish()
            return success()
          }
          if (currentStatus === 'completed' && action === 'complete') {
            if (current) applyProgressRecord(current)
            publish()
            return success()
          }
          if (action === 'complete') {
            const state = snapshot.missionStates[missionId]
            const allTasksComplete = mission.practicalTasks.every((task) =>
              state.completedTaskIds.includes(task.id),
            )
            if (!allTasksComplete) {
              return failure(
                'Complete every practical task before finishing this mission.',
                'checklist_incomplete',
              )
            }
          }

          const requestedAt = new Date().toISOString()
          const write: MissionProgressWrite = {
            missionId,
            status: transition.target,
            startedAt:
              transition.target === 'in_progress'
                ? (current?.startedAt ?? requestedAt)
                : current?.startedAt ?? snapshot.missionStates[missionId].startedAt,
            completedAt:
              transition.target === 'completed' ? requestedAt : null,
            expectedUpdatedAt: current?.updatedAt ?? null,
          }

          let saved: MissionProgressRecord | null
          try {
            saved = await repository.saveMissionProgress(
              write,
              requestController.signal,
            )
          } catch (caught) {
            if (!(caught instanceof LearningRepositoryError)) throw caught
            if (caught.kind === 'network') {
              return refreshAfterAmbiguousWrite(
                missionId,
                transition.target,
                write,
                caught,
              )
            }
            if (caught.databaseCode === '23514' && action === 'complete') {
              const message =
                'The database cannot confirm completion because required checklist rows are not persisted in Stage 2A. Your local checklist selections are retained; completion persistence is deferred until checklist support is added.'
              connection = 'online'
              errorMessage = message
              publish()
              return failure(message, 'checklist_not_persisted')
            }
            return caught.databaseCode === 'needs_review'
              ? statusFailureFromException(caught)
              : setRepositoryFailure(caught)
          }

          if (disposed) return failure('This learning service has been disposed.', 'disposed')
          if (saved) {
            applyProgressRecord(saved)
            if (action === 'skip') {
              const state = snapshot.missionStates[missionId]
              snapshot = {
                ...snapshot,
                missionStates: {
                  ...snapshot.missionStates,
                  [missionId]: freezeTimer(state, Date.now()),
                },
              }
            }
            connection = 'online'
            errorMessage = null
            publish()
            return success()
          }

          current = await repository.fetchMissionProgress(
            missionId,
            requestController.signal,
          )
          if (disposed) return failure('This learning service has been disposed.', 'disposed')
        }

        return failure(
          'Mission progress changed repeatedly in another request. Refresh and retry.',
          'conflict',
        )
      } catch (caught) {
        if (disposed) return failure('This learning service has been disposed.', 'disposed')
        const error =
          caught instanceof LearningRepositoryError
            ? caught
            : new LearningRepositoryError(
                'Mission progress could not be saved.',
                'database',
              )
        return setRepositoryFailure(error)
      } finally {
        if (!disposed) markSaving(missionId, false)
      }
    })
  }

  function statusFailureFromException(caught: unknown): ServiceResult {
    if (caught instanceof LearningRepositoryError) {
      const translated = defaultForRepositoryError(caught)
      connection = translated.connection
      errorMessage = translated.message
      publish()
      return failure(translated.message, caught.databaseCode === 'needs_review'
        ? 'unsupported_status'
        : translated.code)
    }
    return failure('Mission progress could not be mapped safely.', 'database')
  }

  const service: LearningService = {
    userId,

    getSnapshot: () => snapshot,

    getView: () => view,

    subscribe(listener) {
      if (disposed) return () => undefined
      listeners.add(listener)
      return () => listeners.delete(listener)
    },

    initialize: loadProgress,

    refresh: loadProgress,

    dispose() {
      if (disposed) return
      disposed = true
      requestController.abort()
      listeners.clear()
      operationQueues.clear()
    },

    getPhases: () => learningPhases,

    getPhase: (phaseId) => getPhaseById(phaseId),

    getMissions: () => developmentMissions,

    getMission: (missionId) => missionById.get(missionId),

    getCurriculumSlots: () => curriculumSlots,

    startMission(missionId) {
      return persistTransition(missionId, 'start').catch(statusFailureFromException)
    },

    skipMission(missionId) {
      return persistTransition(missionId, 'skip').catch(statusFailureFromException)
    },

    restoreMission(missionId) {
      return persistTransition(missionId, 'restore').catch(statusFailureFromException)
    },

    async toggleTask(missionId, taskId) {
      const mission = missionById.get(missionId)
      const state = snapshot.missionStates[missionId]
      if (!mission || !state) {
        return failure('This mission has not been authored yet.', 'not_found')
      }
      if (state.status === 'completed' || state.status === 'skipped') {
        return failure('Restore this mission before changing its tasks.', 'invalid_transition')
      }
      if (!mission.practicalTasks.some((task) => task.id === taskId)) {
        return failure('That task does not belong to this mission.', 'not_found')
      }
      const taskResult = updateMissionState(missionId, (_mission, currentState) => {
        const completedTaskIds = currentState.completedTaskIds.includes(taskId)
          ? currentState.completedTaskIds.filter((completedId) => completedId !== taskId)
          : [...currentState.completedTaskIds, taskId]
        return { ...currentState, completedTaskIds }
      })
      if (!taskResult.success) return taskResult
      if (state.status !== 'in_progress') {
        const result = await persistTransition(missionId, 'start').catch(
          statusFailureFromException,
        )
        if (!result.success) return result
      }
      return success()
    },

    completeMission(missionId) {
      return persistTransition(missionId, 'complete').catch(statusFailureFromException)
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

    async startTimer(missionId) {
      const state = snapshot.missionStates[missionId]
      if (state?.status === 'completed' || state?.status === 'skipped') {
        return failure('Restore this mission before starting its timer.', 'invalid_transition')
      }
      if (!state) return failure('This mission has not been authored yet.', 'not_found')
      if (state.status !== 'in_progress') {
        const result = await persistTransition(missionId, 'start').catch(
          statusFailureFromException,
        )
        if (!result.success) return result
      }
      return updateMissionState(missionId, (_mission, currentState) => {
        if (currentState.timerStartedAt !== null) return currentState
        return { ...currentState, timerStartedAt: Date.now() }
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

  return service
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
