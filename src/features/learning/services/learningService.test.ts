import { describe, expect, it, vi } from 'vitest'
import { developmentMissions } from '@/features/learning/data/developmentMissions'
import {
  LearningRepositoryError,
  type LearningRepository,
  type MissionProgressRecord,
  type MissionProgressWrite,
} from '@/features/learning/repositories/learningRepository'
import { createLearningService } from '@/features/learning/services/learningService'

function progressRecord(
  missionId: string,
  status: MissionProgressRecord['status'],
  overrides: Partial<MissionProgressRecord> = {},
): MissionProgressRecord {
  return {
    missionId,
    status,
    startedAt: null,
    completedAt: null,
    updatedAt: '2026-12-10T12:00:00.000Z',
    ...overrides,
  }
}

function createRepository(
  initial: MissionProgressRecord[] = [],
  overrides: Partial<LearningRepository> = {},
) {
  const records = new Map(initial.map((record) => [record.missionId, record]))
  const repository: LearningRepository = {
    async fetchMissionProgress(missionId, signal) {
      if (signal.aborted) {
        throw new LearningRepositoryError('Aborted.', 'aborted')
      }
      const record = records.get(missionId)
      return record ? { ...record } : null
    },
    async fetchAllMissionProgress(missionIds, signal) {
      if (signal.aborted) {
        throw new LearningRepositoryError('Aborted.', 'aborted')
      }
      return missionIds.flatMap((missionId) => {
        const record = records.get(missionId)
        return record ? [{ ...record }] : []
      })
    },
    async saveMissionProgress(progress: MissionProgressWrite, signal) {
      if (signal.aborted) {
        throw new LearningRepositoryError('Aborted.', 'aborted')
      }
      const current = records.get(progress.missionId)
      if (
        (progress.expectedUpdatedAt === null && current) ||
        (progress.expectedUpdatedAt !== null &&
          current?.updatedAt !== progress.expectedUpdatedAt)
      ) {
        return null
      }
      const saved = progressRecord(progress.missionId, progress.status, {
        startedAt: progress.startedAt,
        completedAt: progress.completedAt,
        updatedAt: new Date(
          Math.max(
            Date.now(),
            (current ? Date.parse(current.updatedAt) : 0) + 1,
          ),
        ).toISOString(),
      })
      records.set(saved.missionId, saved)
      return { ...saved }
    },
    ...overrides,
  }

  return { repository, records }
}

describe('account-scoped learning service', () => {
  it('maps absent and every UI-supported database status', async () => {
    const missions = developmentMissions.slice(0, 4)
    const { repository } = createRepository([
      progressRecord(missions[0].id, 'not_started'),
      progressRecord(missions[1].id, 'in_progress', {
        startedAt: '2026-12-09T12:00:00.000Z',
      }),
      progressRecord(missions[2].id, 'completed', {
        completedAt: '2026-12-10T12:00:00.000Z',
      }),
      progressRecord(missions[3].id, 'skipped'),
    ])
    const service = createLearningService('user-a', repository)

    expect(await service.initialize()).toEqual({ success: true })
    const states = service.getSnapshot().missionStates

    expect(states[missions[0].id].status).toBe('available')
    expect(states[missions[1].id]).toMatchObject({
      status: 'in_progress',
      startedAt: '2026-12-09T12:00:00.000Z',
    })
    expect(states[missions[2].id]).toMatchObject({
      status: 'completed',
      completedAt: '2026-12-10T12:00:00.000Z',
    })
    expect(states[missions[3].id].status).toBe('skipped')
    expect(states[developmentMissions[4].id].status).toBe('available')
    service.dispose()
  })

  it('surfaces needs_review instead of mapping it to an available status', async () => {
    const mission = developmentMissions[0]
    const { repository } = createRepository([
      progressRecord(mission.id, 'needs_review'),
    ])
    const service = createLearningService('user-a', repository)

    const result = await service.initialize()

    expect(result).toMatchObject({
      success: false,
      code: 'unsupported_status',
    })
    expect(service.getView()).toMatchObject({
      lifecycle: 'error',
      error: expect.stringContaining('needs_review'),
    })
    service.dispose()
  })

  it('upserts idempotently and serializes duplicate start requests', async () => {
    const mission = developmentMissions[0]
    const { repository, records } = createRepository()
    const save = vi.spyOn(repository, 'saveMissionProgress')
    const service = createLearningService('user-a', repository)
    await service.initialize()

    const results = await Promise.all([
      service.startMission(mission.id),
      service.startMission(mission.id),
    ])

    expect(results).toEqual([{ success: true }, { success: true }])
    expect(records.size).toBe(1)
    expect(records.get(mission.id)?.status).toBe('in_progress')
    expect(save).toHaveBeenCalledTimes(1)
    service.dispose()
  })

  it('applies only database-confirmed status and preserves timestamps through transitions', async () => {
    const mission = developmentMissions[1]
    const { repository } = createRepository()
    const service = createLearningService('user-a', repository)
    await service.initialize()

    expect(await service.startMission(mission.id)).toEqual({ success: true })
    const startedAt = service.getSnapshot().missionStates[mission.id].startedAt
    expect(startedAt).not.toBeNull()
    expect(service.getSnapshot().missionStates[mission.id].status).toBe(
      'in_progress',
    )

    expect(await service.skipMission(mission.id)).toEqual({ success: true })
    expect(service.getSnapshot().missionStates[mission.id]).toMatchObject({
      status: 'skipped',
      startedAt,
      completedAt: null,
    })
    expect(await service.restoreMission(mission.id)).toEqual({ success: true })
    expect(service.getSnapshot().missionStates[mission.id]).toMatchObject({
      status: 'available',
      startedAt,
      completedAt: null,
    })
    service.dispose()
  })

  it('preserves transition rules when the database has newer state', async () => {
    const mission = developmentMissions[2]
    const record = progressRecord(mission.id, 'completed', {
      completedAt: '2026-12-10T12:00:00.000Z',
    })
    const { repository } = createRepository([record])
    const service = createLearningService('user-a', repository)
    await service.initialize()

    expect(await service.startMission(mission.id)).toMatchObject({
      success: false,
      code: 'invalid_transition',
    })
    expect(service.getSnapshot().missionStates[mission.id]).toMatchObject({
      status: 'completed',
      completedAt: record.completedAt,
    })
    service.dispose()
  })

  it('reconciles an ambiguous network write before reporting failure', async () => {
    const mission = developmentMissions[3]
    const { repository, records } = createRepository()
    const save = repository.saveMissionProgress
    repository.saveMissionProgress = async (progress, signal) => {
      await save(progress, signal)
      throw new LearningRepositoryError('Network connection lost.', 'network')
    }
    const service = createLearningService('user-a', repository)
    await service.initialize()

    expect(await service.startMission(mission.id)).toEqual({ success: true })
    expect(service.getSnapshot().missionStates[mission.id].status).toBe(
      'in_progress',
    )
    expect(records.get(mission.id)?.status).toBe('in_progress')
    expect(service.getView().connection).toBe('online')
    service.dispose()
  })

  it('keeps state unchanged and surfaces an offline error when a write did not commit', async () => {
    const mission = developmentMissions[4]
    const { repository } = createRepository()
    repository.saveMissionProgress = async () => {
      throw new LearningRepositoryError('Local Supabase is unavailable.', 'network')
    }
    const service = createLearningService('user-a', repository)
    await service.initialize()

    const result = await service.startMission(mission.id)

    expect(result).toMatchObject({ success: false, code: 'network' })
    expect(service.getSnapshot().missionStates[mission.id].status).toBe(
      'available',
    )
    expect(service.getView()).toMatchObject({
      lifecycle: 'ready',
      connection: 'offline',
    })
    service.dispose()
  })

  it('shows session expiration distinctly from a network failure', async () => {
    const { repository } = createRepository([], {
      async fetchAllMissionProgress() {
        throw new LearningRepositoryError('Sign in again.', 'authentication')
      },
    })
    const service = createLearningService('user-a', repository)

    expect(await service.initialize()).toMatchObject({
      success: false,
      code: 'authentication',
    })
    expect(service.getView()).toMatchObject({
      lifecycle: 'error',
      connection: 'authentication_error',
    })
    service.dispose()
  })

  it('does not apply an in-flight response after disposal', async () => {
    const mission = developmentMissions[5]
    let resolveWrite: ((record: MissionProgressRecord) => void) | undefined
    const { repository } = createRepository()
    repository.saveMissionProgress = () =>
      new Promise((resolve) => {
        resolveWrite = (record) => resolve(record)
      })
    const service = createLearningService('user-a', repository)
    await service.initialize()

    const resultPromise = service.startMission(mission.id)
    await vi.waitFor(() => expect(resolveWrite).toBeTypeOf('function'))
    service.dispose()
    resolveWrite?.(
      progressRecord(mission.id, 'in_progress', {
        startedAt: '2026-12-10T12:00:00.000Z',
      }),
    )

    expect(await resultPromise).toMatchObject({
      success: false,
      code: 'disposed',
    })
    expect(service.getSnapshot().missionStates[mission.id].status).toBe(
      'available',
    )
  })

  it('requires every authored mission ID in repository results', async () => {
    const { repository } = createRepository([
      progressRecord('not-in-curriculum', 'skipped'),
    ])
    repository.fetchAllMissionProgress = async () => [
      progressRecord('not-in-curriculum', 'skipped'),
    ]
    const service = createLearningService('user-a', repository)

    expect(await service.initialize()).toMatchObject({
      success: false,
      code: 'database',
    })
    expect(service.getView().error).toContain('not present in the authored curriculum')
    service.dispose()
  })
})
