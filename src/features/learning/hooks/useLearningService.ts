import { useLearningServiceContext } from '@/features/learning/providers/LearningServiceProvider'

export function useLearningService() {
  const context = useLearningServiceContext()

  return {
    snapshot: context.view?.snapshot ?? null,
    service: context.service,
    lifecycle: context.lifecycle,
    connection: context.view?.connection ?? 'online',
    error: context.error,
    savingMissionIds: context.view?.savingMissionIds ?? [],
    retry: context.retry,
  }
}
