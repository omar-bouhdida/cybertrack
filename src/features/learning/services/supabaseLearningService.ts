import { getSupabaseClient } from '@/lib/supabase'
import { createSupabaseLearningRepository } from '@/features/learning/repositories/supabaseLearningRepository'
import { createLearningService } from './learningService'

export function createSupabaseLearningService(userId: string) {
  const supabase = getSupabaseClient()
  return createLearningService(
    userId,
    createSupabaseLearningRepository(supabase, userId),
  )
}
