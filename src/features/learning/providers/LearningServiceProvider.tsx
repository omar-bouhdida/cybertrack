import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from '@/features/auth/useAuth'
import type {
  LearningService,
  LearningServiceLifecycle,
  LearningServiceView,
} from '@/features/learning/types'
import { createSupabaseLearningService } from '@/features/learning/services/supabaseLearningService'

interface LearningServiceContextValue {
  service: LearningService | null
  view: LearningServiceView | null
  lifecycle: LearningServiceLifecycle
  error: string | null
  retry: () => void
}

type LearningServiceFactory = (userId: string) => LearningService

const defaultLearningServiceFactory: LearningServiceFactory =
  createSupabaseLearningService

const LearningServiceContext =
  createContext<LearningServiceContextValue | null>(null)

interface ServiceRecord {
  userId: string
  service: LearningService
  view: LearningServiceView
}

interface ConstructionError {
  userId: string
  message: string
}

export function LearningServiceProvider({
  children,
  serviceFactory = defaultLearningServiceFactory,
}: {
  children: ReactNode
  serviceFactory?: LearningServiceFactory
}) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [record, setRecord] = useState<ServiceRecord | null>(null)
  const [constructionError, setConstructionError] =
    useState<ConstructionError | null>(null)
  const [retryGeneration, setRetryGeneration] = useState(0)

  useEffect(() => {
    if (!userId) return

    let active = true
    let service: LearningService
    try {
      service = serviceFactory(userId)
    } catch (caught) {
      if (active) {
        setConstructionError({
          userId,
          message:
            caught instanceof Error
              ? caught.message
              : 'Learning progress could not be configured.',
        })
      }
      return
    }

    setConstructionError(null)
    setRecord({ userId, service, view: service.getView() })
    const unsubscribe = service.subscribe(() => {
      if (active) {
        setRecord({ userId, service, view: service.getView() })
      }
    })
    void service.initialize()

    return () => {
      active = false
      unsubscribe()
      service.dispose()
    }
  }, [retryGeneration, serviceFactory, userId])

  const retry = useCallback(() => {
    if (record?.userId === userId && record.service) {
      void record.service.refresh()
      return
    }
    setRetryGeneration((current) => current + 1)
  }, [record, userId])

  const visibleRecord = record?.userId === userId ? record : null
  const visibleError =
    constructionError?.userId === userId ? constructionError.message : null
  const contextValue = useMemo<LearningServiceContextValue>(
    () => ({
      service: visibleRecord?.service ?? null,
      view: visibleRecord?.view ?? null,
      lifecycle: visibleRecord?.view.lifecycle ?? (visibleError ? 'error' : 'loading'),
      error: visibleRecord?.view.error ?? visibleError,
      retry,
    }),
    [retry, visibleError, visibleRecord],
  )

  return (
    <LearningServiceContext.Provider value={contextValue}>
      {children}
    </LearningServiceContext.Provider>
  )
}

export function useLearningServiceContext(): LearningServiceContextValue {
  const context = useContext(LearningServiceContext)
  if (!context) {
    throw new Error(
      'useLearningService must be used inside LearningServiceProvider.',
    )
  }
  return context
}
