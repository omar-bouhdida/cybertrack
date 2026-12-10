import {
  LearningRepositoryError,
  type LearningRepository,
  type MissionProgressRecord,
  type MissionProgressWrite,
} from './learningRepository'

export function createDevelopmentLearningRepository(
  initialRecords: readonly MissionProgressRecord[] = [],
): LearningRepository {
  const records = new Map(
    initialRecords.map((record) => [record.missionId, { ...record }]),
  )

  return {
    async fetchMissionProgress(missionId, signal) {
      if (signal.aborted) {
        throw new LearningRepositoryError(
          'The development request was cancelled.',
          'aborted',
        )
      }
      const record = records.get(missionId)
      return record ? { ...record } : null
    },

    async fetchAllMissionProgress(missionIds, signal) {
      if (signal.aborted) {
        throw new LearningRepositoryError(
          'The development request was cancelled.',
          'aborted',
        )
      }
      return missionIds.flatMap((missionId) => {
        const record = records.get(missionId)
        return record ? [{ ...record }] : []
      })
    },

    async saveMissionProgress(progress: MissionProgressWrite, signal) {
      if (signal.aborted) {
        throw new LearningRepositoryError(
          'The development request was cancelled.',
          'aborted',
        )
      }
      const current = records.get(progress.missionId)
      if (
        (progress.expectedUpdatedAt === null && current) ||
        (progress.expectedUpdatedAt !== null &&
          current?.updatedAt !== progress.expectedUpdatedAt)
      ) {
        return null
      }

      const saved: MissionProgressRecord = {
        missionId: progress.missionId,
        status: progress.status,
        startedAt: progress.startedAt,
        completedAt: progress.completedAt,
        updatedAt: new Date(
          Math.max(
            Date.now(),
            (current ? Date.parse(current.updatedAt) : 0) + 1,
          ),
        ).toISOString(),
      }
      records.set(progress.missionId, saved)
      return { ...saved }
    },
  }
}
