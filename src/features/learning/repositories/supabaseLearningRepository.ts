import type { SupabaseClient } from '@supabase/supabase-js'
import {
  LearningRepositoryError,
  type DatabaseMissionStatus,
  type LearningRepository,
  type MissionProgressRecord,
  type MissionProgressWrite,
} from './learningRepository'

const progressColumns =
  'mission_id,status,started_at,completed_at,updated_at'

const databaseStatuses: readonly DatabaseMissionStatus[] = [
  'not_started',
  'in_progress',
  'completed',
  'skipped',
  'needs_review',
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function parseProgressRecord(value: unknown): MissionProgressRecord {
  if (!isRecord(value)) {
    throw new LearningRepositoryError(
      'Supabase returned an invalid mission progress row.',
      'database',
    )
  }

  const { mission_id, status, started_at, completed_at, updated_at } = value
  if (
    typeof mission_id !== 'string' ||
    typeof status !== 'string' ||
    !databaseStatuses.includes(status as DatabaseMissionStatus) ||
    (started_at !== null && typeof started_at !== 'string') ||
    (completed_at !== null && typeof completed_at !== 'string') ||
    typeof updated_at !== 'string'
  ) {
    throw new LearningRepositoryError(
      'Supabase returned a mission progress row that does not match the database schema.',
      'database',
    )
  }

  return {
    missionId: mission_id,
    status: status as DatabaseMissionStatus,
    startedAt: started_at,
    completedAt: completed_at,
    updatedAt: updated_at,
  }
}

function getErrorFields(error: unknown): {
  code?: string
  message: string
  name?: string
  status?: number
} {
  if (!isRecord(error)) {
    return { message: 'The database request failed.' }
  }
  return {
    code: typeof error.code === 'string' ? error.code : undefined,
    message:
      typeof error.message === 'string'
        ? error.message
        : 'The database request failed.',
    name: typeof error.name === 'string' ? error.name : undefined,
    status: typeof error.status === 'number' ? error.status : undefined,
  }
}

function translateError(error: unknown, signal: AbortSignal): LearningRepositoryError {
  if (error instanceof LearningRepositoryError) return error
  if (signal.aborted) {
    return new LearningRepositoryError(
      'The request was cancelled because the authenticated account changed.',
      'aborted',
    )
  }

  const fields = getErrorFields(error)
  if (
    fields.status === 401 ||
    fields.code === 'PGRST301' ||
    fields.code === 'PGRST302' ||
    /jwt.*expired|token.*expired/iu.test(fields.message) ||
    fields.code === '42501' ||
    fields.name === 'AuthSessionMissingError'
  ) {
    return new LearningRepositoryError(
      'Your authentication session is no longer valid. Sign in again and retry.',
      'authentication',
      fields.code,
    )
  }
  if (fields.code === '23505') {
    return new LearningRepositoryError(
      'Mission progress changed in another request. Refresh and retry.',
      'conflict',
      fields.code,
    )
  }
  if (
    error instanceof TypeError ||
    /fetch|network|timeout|offline|connection/iu.test(fields.message)
  ) {
    return new LearningRepositoryError(
      'Could not reach local Supabase. Check that the local service is running, then retry.',
      'network',
      fields.code,
    )
  }

  return new LearningRepositoryError(
    fields.code === '23514'
      ? 'The database rejected this mission status. Required mission tasks may not be persisted yet.'
      : 'The database could not save mission progress.',
    'database',
    fields.code,
  )
}

export function createSupabaseLearningRepository(
  supabase: SupabaseClient,
  scopedUserId: string,
): LearningRepository {
  async function getSessionUserId(signal: AbortSignal): Promise<string> {
    if (signal.aborted) {
      throw new LearningRepositoryError(
        'The request was cancelled because the authenticated account changed.',
        'aborted',
      )
    }

    try {
      const { data, error } = await supabase.auth.getSession()
      if (error) throw error
      const userId = data.session?.user.id
      if (!userId || userId !== scopedUserId) {
        throw new LearningRepositoryError(
          'The authenticated account changed. Reload learning progress before retrying.',
          'authentication',
        )
      }
      return userId
    } catch (error) {
      throw translateError(error, signal)
    }
  }

  async function fetchMissionProgress(
    missionId: string,
    signal: AbortSignal,
  ): Promise<MissionProgressRecord | null> {
    const userId = await getSessionUserId(signal)
    try {
      let query = supabase
        .from('user_mission_progress')
        .select(progressColumns)
        .eq('user_id', userId)
        .eq('mission_id', missionId)
        .abortSignal(signal)
        .maybeSingle()
      const { data, error } = await query
      if (error) throw error
      return data === null ? null : parseProgressRecord(data)
    } catch (error) {
      throw translateError(error, signal)
    }
  }

  async function fetchAllMissionProgress(
    missionIds: readonly string[],
    signal: AbortSignal,
  ): Promise<MissionProgressRecord[]> {
    if (missionIds.length === 0) return []
    const userId = await getSessionUserId(signal)
    try {
      const { data, error } = await supabase
        .from('user_mission_progress')
        .select(progressColumns)
        .eq('user_id', userId)
        .in('mission_id', [...missionIds])
        .abortSignal(signal)
      if (error) throw error
      if (!Array.isArray(data)) {
        throw new LearningRepositoryError(
          'Supabase returned an invalid mission progress result.',
          'database',
        )
      }
      return data.map(parseProgressRecord)
    } catch (error) {
      throw translateError(error, signal)
    }
  }

  async function saveMissionProgress(
    progress: MissionProgressWrite,
    signal: AbortSignal,
  ): Promise<MissionProgressRecord | null> {
    const userId = await getSessionUserId(signal)
    const values = {
      user_id: userId,
      mission_id: progress.missionId,
      status: progress.status,
      started_at: progress.startedAt,
      completed_at: progress.completedAt,
    }

    try {
      if (progress.expectedUpdatedAt === null) {
        const { data, error } = await supabase
          .from('user_mission_progress')
          .upsert(values, {
            onConflict: 'user_id,mission_id',
            ignoreDuplicates: true,
          })
          .select(progressColumns)
          .abortSignal(signal)
          .maybeSingle()
        if (error) throw error
        return data === null ? null : parseProgressRecord(data)
      }

      const { data, error } = await supabase
        .from('user_mission_progress')
        .update({
          status: progress.status,
          started_at: progress.startedAt,
          completed_at: progress.completedAt,
        })
        .eq('user_id', userId)
        .eq('mission_id', progress.missionId)
        .eq('updated_at', progress.expectedUpdatedAt)
        .select(progressColumns)
        .abortSignal(signal)
        .maybeSingle()
      if (error) throw error
      return data === null ? null : parseProgressRecord(data)
    } catch (error) {
      throw translateError(error, signal)
    }
  }

  return {
    fetchMissionProgress,
    fetchAllMissionProgress,
    saveMissionProgress,
  }
}
