import { createClient } from '@supabase/supabase-js'
import type { Session, User } from '@supabase/supabase-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  LearningRepositoryError,
  type DatabaseMissionStatus,
} from '@/features/learning/repositories/learningRepository'
import { createSupabaseLearningRepository } from '@/features/learning/repositories/supabaseLearningRepository'

const localUrl = 'http://127.0.0.1:54321'
const publicKey = 'test-public-anon-key'
let clientIndex = 0

function sessionFor(userId: string): Session {
  const user: User = {
    id: userId,
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {},
    aud: 'authenticated',
    created_at: '2026-01-01T00:00:00.000Z',
  }
  return {
    access_token: 'test-access-token',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: 1893456000,
    refresh_token: 'test-refresh-token',
    user,
  }
}

interface ResponsePlan {
  data?: unknown
  status?: number
  error?: { code: string; message: string }
}

function harness(
  plans: ResponsePlan[],
  authenticatedUserId: string | null = 'user-a',
) {
  const fetchMock = vi.fn<typeof fetch>(async () => {
    const plan = plans.shift() ?? { data: [] }
    const body = plan.error ?? plan.data
    return new Response(body === undefined ? null : JSON.stringify(body), {
      status: plan.status ?? 200,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  const supabase = createClient(localUrl, publicKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: `learning-repository-test-${clientIndex++}`,
    },
    global: { fetch: fetchMock },
  })
  const getSession = vi.spyOn(supabase.auth, 'getSession')
  if (authenticatedUserId) {
    getSession.mockResolvedValue({
      data: { session: sessionFor(authenticatedUserId) },
      error: null,
    })
  } else {
    getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    })
  }
  return {
    fetchMock,
    repository: createSupabaseLearningRepository(supabase, 'user-a'),
  }
}

const row = (
  status: DatabaseMissionStatus = 'in_progress',
  overrides: Record<string, unknown> = {},
) => ({
  mission_id: 'mission-001',
  status,
  started_at: '2026-12-10T12:00:00.000Z',
  completed_at: null,
  updated_at: '2026-12-10T12:00:00.000Z',
  ...overrides,
})

const signal = () => new AbortController().signal

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Supabase learning repository', () => {
  it('maps every database status and scopes reads to the authenticated user', async () => {
    const statuses: DatabaseMissionStatus[] = [
      'not_started',
      'in_progress',
      'completed',
      'skipped',
      'needs_review',
    ]
    for (const status of statuses) {
      const { repository, fetchMock } = harness([
        { data: [row(status)] },
      ])
      const [record] = await repository.fetchAllMissionProgress(
        ['mission-001'],
        signal(),
      )

      expect(record.status).toBe(status)
      const [requestUrl] = fetchMock.mock.calls[0]
      expect(new URL(String(requestUrl)).searchParams.get('user_id')).toBe(
        'eq.user-a',
      )
    }
  })

  it('returns null for a missing mission progress row', async () => {
    const { repository } = harness([{ data: null }])

    await expect(
      repository.fetchMissionProgress('mission-001', signal()),
    ).resolves.toBeNull()
  })

  it('uses the authenticated session user for idempotent inserts', async () => {
    const { repository, fetchMock } = harness([
      { data: row('in_progress') },
    ])

    const saved = await repository.saveMissionProgress(
      {
        missionId: 'mission-001',
        status: 'in_progress',
        startedAt: '2026-12-10T12:00:00.000Z',
        completedAt: null,
        expectedUpdatedAt: null,
      },
      signal(),
    )

    expect(saved?.status).toBe('in_progress')
    const [requestUrl, requestInit] = fetchMock.mock.calls[0]
    const parsedUrl = new URL(String(requestUrl))
    expect(parsedUrl.searchParams.get('on_conflict')).toBe('user_id,mission_id')
    expect(requestInit?.method).toBe('POST')
    expect(String(requestInit?.body)).toContain('"user_id":"user-a"')
    expect(new Headers(requestInit?.headers).get('Prefer')).toContain(
      'resolution=ignore-duplicates',
    )
  })

  it('uses timestamp compare-and-swap updates and never accepts a UI user ID', async () => {
    const { repository, fetchMock } = harness([
      { data: row('skipped') },
    ])

    await repository.saveMissionProgress(
      {
        missionId: 'mission-001',
        status: 'skipped',
        startedAt: null,
        completedAt: null,
        expectedUpdatedAt: '2026-12-10T12:00:00.000Z',
      },
      signal(),
    )

    const [requestUrl, requestInit] = fetchMock.mock.calls[0]
    const parsedUrl = new URL(String(requestUrl))
    expect(parsedUrl.searchParams.get('user_id')).toBe('eq.user-a')
    expect(parsedUrl.searchParams.get('updated_at')).toBe(
      'eq.2026-12-10T12:00:00.000Z',
    )
    expect(requestInit?.method).toBe('PATCH')
  })

  it('rejects a session that is absent or belongs to another account', async () => {
    const absent = harness([], null)
    await expect(
      absent.repository.fetchAllMissionProgress(['mission-001'], signal()),
    ).rejects.toMatchObject({ kind: 'authentication' })
    expect(absent.fetchMock).not.toHaveBeenCalled()

    const switched = harness([], 'user-b')
    await expect(
      switched.repository.fetchMissionProgress('mission-001', signal()),
    ).rejects.toMatchObject({ kind: 'authentication' })
    expect(switched.fetchMock).not.toHaveBeenCalled()
  })

  it('rejects malformed or unsupported database statuses', async () => {
    const { repository } = harness([
      { data: [row('in_progress', { status: 'unknown' })] },
    ])

    await expect(
      repository.fetchAllMissionProgress(['mission-001'], signal()),
    ).rejects.toMatchObject({
      kind: 'database',
      message: expect.stringContaining('does not match the database schema'),
    })
  })

  it('reports database constraint errors and session expiration distinctly', async () => {
    const invalidReference = harness([
      {
        status: 400,
        error: {
          code: '23503',
          message: 'mission_id violates a foreign key constraint',
        },
      },
    ])
    await expect(
      invalidReference.repository.saveMissionProgress(
        {
          missionId: 'unknown',
          status: 'in_progress',
          startedAt: null,
          completedAt: null,
          expectedUpdatedAt: null,
        },
        signal(),
      ),
    ).rejects.toMatchObject({ kind: 'database', databaseCode: '23503' })

    const expired = harness([
      {
        status: 401,
        error: { code: 'PGRST301', message: 'JWT expired' },
      },
    ])
    await expect(
      expired.repository.fetchAllMissionProgress(['mission-001'], signal()),
    ).rejects.toMatchObject({ kind: 'authentication' })
  })

  it('maps a failed local session request to an actionable network error', async () => {
    const supabase = createClient(localUrl, publicKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: `learning-repository-test-${clientIndex++}`,
      },
    })
    vi.spyOn(supabase.auth, 'getSession').mockRejectedValue(
      new TypeError('Failed to fetch'),
    )
    const failingRepository = createSupabaseLearningRepository(
      supabase,
      'user-a',
    )

    await expect(
      failingRepository.fetchAllMissionProgress(['mission-001'], signal()),
    ).rejects.toMatchObject({
      kind: 'network',
      message: expect.stringContaining('local Supabase'),
    })
  })

  it('surfaces aborted account-switch requests', async () => {
    const { repository } = harness([{ data: [] }])
    const controller = new AbortController()
    controller.abort()

    await expect(
      repository.fetchAllMissionProgress(['mission-001'], controller.signal),
    ).rejects.toBeInstanceOf(LearningRepositoryError)
  })
})
