import { createDevelopmentLearningRepository } from '@/features/learning/repositories/developmentLearningRepository'
import type { MissionProgressRecord } from '@/features/learning/repositories/learningRepository'
import { createLearningService } from '@/features/learning/services/learningService'
import type { LearningService } from '@/features/learning/types'

export interface DevelopmentLearningServiceOptions {
  userId?: string
  initialProgress?: readonly MissionProgressRecord[]
}

export function createDevelopmentLearningService(
  options: DevelopmentLearningServiceOptions = {},
): LearningService {
  return createLearningService(
    options.userId ?? 'development-test-user',
    createDevelopmentLearningRepository(options.initialProgress),
  )
}

export { getElapsedMissionSeconds } from '@/features/learning/services/learningService'
