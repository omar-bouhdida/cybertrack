import { useSyncExternalStore } from 'react'
import { developmentLearningService } from '@/features/learning/services/developmentLearningService'

export function useLearningService() {
  const snapshot = useSyncExternalStore(
    developmentLearningService.subscribe,
    developmentLearningService.getSnapshot,
    developmentLearningService.getSnapshot,
  )

  return {
    snapshot,
    service: developmentLearningService,
  }
}
