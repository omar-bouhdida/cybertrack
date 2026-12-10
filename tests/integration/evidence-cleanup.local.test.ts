import { randomUUID } from 'node:crypto'
import { afterAll, describe, expect, it } from 'vitest'
import {
  createEvidenceCleanupWorker,
  readCleanupConfig,
  type CleanupConfig,
} from '../../scripts/evidence-cleanup-worker.js'

const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '')
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
const anonKey = process.env.SUPABASE_ANON_KEY?.trim()
const enabled = Boolean(supabaseUrl && serviceRoleKey && anonKey)

if (enabled) {
  const hostname = new URL(supabaseUrl!).hostname
  if (
    !['localhost', '127.0.0.1'].includes(hostname) ||
    new URL(supabaseUrl!).protocol !== 'http:'
  ) {
    throw new Error('Local worker integration tests refuse non-local Supabase URLs.')
  }
}

interface ApiOptions {
  key?: string
  accessToken?: string
  body?: unknown
  rawBody?: string
  contentType?: string
  prefer?: string
  method?: string
}

async function api(path: string, options: ApiOptions = {}): Promise<Response> {
  const headers = new Headers({
    apikey: options.key ?? serviceRoleKey!,
  })
  if (options.accessToken) {
    headers.set('Authorization', `Bearer ${options.accessToken}`)
  } else {
    headers.set('Authorization', `Bearer ${options.key ?? serviceRoleKey!}`)
  }
  if (options.body !== undefined || options.rawBody !== undefined) {
    headers.set(
      'Content-Type',
      options.contentType ?? 'application/json',
    )
  }
  if (options.prefer) headers.set('Prefer', options.prefer)
  return fetch(`${supabaseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body:
      options.rawBody ??
      (options.body === undefined ? undefined : JSON.stringify(options.body)),
  })
}

async function requireOk(response: Response, action: string): Promise<unknown> {
  if (!response.ok) {
    throw new Error(`${action} failed with local Supabase HTTP ${response.status}.`)
  }
  const text = await response.text()
  return text ? (JSON.parse(text) as unknown) : null
}

const createdUserIds: string[] = []
const createdObjectPaths: string[] = []
let workerConfig: CleanupConfig | undefined
let cleanupAccessToken: string | undefined
let cleanupEvidenceIds: string[] = []
let queueIsolated = false

async function removeTestObject(storagePath: string): Promise<void> {
  const response = await api('/storage/v1/object/cybertrack-evidence', {
    method: 'DELETE',
    body: { prefixes: [storagePath] },
  })
  if (response.ok || response.status === 404) return
  const responseText = await response.text()
  if (response.status === 400 && /not found/iu.test(responseText)) return
  throw new Error(
    `Test Storage cleanup failed with local Supabase HTTP ${response.status}.`,
  )
}

async function expectStorageObjectAbsent(
  storagePath: string,
  accessToken: string,
): Promise<void> {
  const response = await api(
    `/storage/v1/object/authenticated/cybertrack-evidence/${storagePath
      .split('/')
      .map(encodeURIComponent)
      .join('/')}`,
    { key: anonKey, accessToken },
  )
  if (response.status === 404) return
  if (response.status === 400) {
    const body = await response.text()
    if (/not found/iu.test(body)) return
  }
  throw new Error(
    `Expected disposable Storage object to be absent; received HTTP ${response.status}.`,
  )
}

afterAll(async () => {
  if (!enabled || !workerConfig) return
  const cleanupErrors: unknown[] = []
  if (queueIsolated && cleanupAccessToken && cleanupEvidenceIds.length > 0) {
    for (const evidenceId of cleanupEvidenceIds) {
      try {
        await requireOk(
          await api('/rest/v1/rpc/request_mission_evidence_deletion', {
            key: anonKey,
            accessToken: cleanupAccessToken,
            method: 'POST',
            body: { p_evidence_id: evidenceId },
          }),
          'Queue remaining disposable evidence',
        )
      } catch (error) {
        cleanupErrors.push(error)
      }
    }
  }
  if (queueIsolated) {
    const worker = createEvidenceCleanupWorker(workerConfig)
    try {
      await worker.runOnce()
    } catch (error) {
      cleanupErrors.push(error)
    }
  }

  for (const storagePath of createdObjectPaths) {
    try {
      await removeTestObject(storagePath)
    } catch (error) {
      cleanupErrors.push(error)
    }
  }
  for (const userId of createdUserIds) {
    try {
      await requireOk(
        await api(`/auth/v1/admin/users/${userId}`, { method: 'DELETE' }),
        'Delete disposable Auth user',
      )
    } catch (error) {
      cleanupErrors.push(error)
    }
  }
  if (cleanupErrors.length > 0) {
    throw new AggregateError(cleanupErrors, 'Local worker test cleanup failed.')
  }
})

describe('local evidence cleanup worker integration', () => {
  it.skipIf(!enabled)(
    'deletes owner-requested evidence, rejects path reuse, and recovers expired claims',
    async () => {
      workerConfig = {
        ...readCleanupConfig({
          ...process.env,
          SUPABASE_URL: supabaseUrl,
          SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey,
        }),
        batchSize: 1,
      }

      const preexistingJobs = await requireOk(
        await api(
          '/rest/v1/evidence_storage_deletion_queue?processed_at=is.null&select=id&limit=1',
        ),
        'Queue isolation check',
      )
      expect(preexistingJobs).toEqual([])
      queueIsolated = true

      const userEmail = `evidence-worker-${randomUUID()}@example.invalid`
      const password = `${randomUUID()}Aa1!`
      const created = (await requireOk(
        await api('/auth/v1/admin/users', {
          method: 'POST',
          body: { email: userEmail, password, email_confirm: true },
        }),
        'Create disposable Auth user',
      )) as { id: string }
      createdUserIds.push(created.id)

      const login = (await requireOk(
        await api('/auth/v1/token?grant_type=password', {
          key: anonKey,
          method: 'POST',
          body: { email: userEmail, password },
        }),
        'Sign in disposable Auth user',
      )) as { access_token: string }
      cleanupAccessToken = login.access_token
      const profileRows = (await requireOk(
        await api(`/rest/v1/profiles?id=eq.${created.id}&select=id`, {
          key: anonKey,
          accessToken: login.access_token,
        }),
        'Verify profile creation trigger',
      )) as Array<{ id: string }>
      expect(profileRows).toEqual([{ id: created.id }])

      const missionRows = (await requireOk(
        await api(
          '/rest/v1/missions?select=id&publication_state=eq.published&limit=1',
          { key: anonKey },
        ),
        'Read a published mission',
      )) as Array<{ id: string }>
      expect(missionRows.length).toBeGreaterThan(0)

      async function createEvidence(upload: boolean): Promise<{
        id: string
        path: string
      }> {
        const path = `${created.id}/missions/${missionRows[0].id}/${randomUUID()}.txt`
        if (upload) {
          const response = await api(
            `/storage/v1/object/cybertrack-evidence/${path
              .split('/')
              .map(encodeURIComponent)
              .join('/')}`,
            {
              key: anonKey,
              accessToken: login.access_token,
              method: 'POST',
              rawBody: 'isolated worker integration object',
              contentType: 'text/plain',
            },
          )
          if (!response.ok) {
            throw new Error(
              `Upload disposable Storage object failed with HTTP ${response.status}.`,
            )
          }
          createdObjectPaths.push(path)
        }

        const rows = (await requireOk(
          await api('/rest/v1/mission_evidence', {
            key: anonKey,
            accessToken: login.access_token,
            method: 'POST',
            prefer: 'return=representation',
            body: {
              user_id: created.id,
              mission_id: missionRows[0].id,
              evidence_type: 'file',
              title: 'Worker integration test',
              file_name: `${randomUUID()}.txt`,
              storage_path: path,
              file_type: 'text/plain',
              file_size: 32,
            },
          }),
          'Insert disposable evidence metadata',
        )) as Array<{ id: string }>
        const evidence = rows[0]
        if (!evidence?.id) throw new Error('Evidence insert returned no identifier.')
        cleanupEvidenceIds.push(evidence.id)
        return { id: evidence.id, path }
      }

      async function requestDeletion(evidenceId: string): Promise<void> {
        await requireOk(
          await api('/rest/v1/rpc/request_mission_evidence_deletion', {
            key: anonKey,
            accessToken: login.access_token,
            method: 'POST',
            body: { p_evidence_id: evidenceId },
          }),
          'Request evidence deletion',
        )
        cleanupEvidenceIds = cleanupEvidenceIds.filter(
          (id) => id !== evidenceId,
        )
      }

      const uploaded = await createEvidence(true)
      await requestDeletion(uploaded.id)

      const pathReuse = await api('/rest/v1/mission_evidence', {
        key: anonKey,
        accessToken: login.access_token,
        method: 'POST',
        body: {
          user_id: created.id,
          mission_id: missionRows[0].id,
          evidence_type: 'file',
          title: 'Must be rejected while cleanup is pending',
          file_name: 'reused.txt',
          storage_path: uploaded.path,
          file_type: 'text/plain',
          file_size: 1,
        },
      })
      expect(pathReuse.ok).toBe(false)

      const worker = createEvidenceCleanupWorker(workerConfig)
      const concurrentResults = await Promise.all([
        worker.runOnce(),
        worker.runOnce(),
      ])
      expect(concurrentResults.reduce((total, count) => total + count, 0)).toBe(
        1,
      )

      const completed = (await requireOk(
        await api(
          `/rest/v1/evidence_storage_deletion_queue?storage_path=eq.${encodeURIComponent(uploaded.path)}&select=id,status,processed_at,attempt_count`,
        ),
        'Read completed deletion job',
      )) as Array<{
        id: string
        status: string
        processed_at: string | null
        attempt_count: number
      }>
      expect(completed).toHaveLength(1)
      expect(completed[0]).toMatchObject({ status: 'completed', attempt_count: 1 })
      expect(completed[0].processed_at).toBeTruthy()
      await expectStorageObjectAbsent(uploaded.path, login.access_token)

      const absent = await createEvidence(false)
      await requestDeletion(absent.id)

      const claimRows = (await requireOk(
        await api('/rest/v1/rpc/claim_evidence_storage_deletion_jobs', {
          method: 'POST',
          body: {
            p_batch_size: 1,
            p_lease_seconds: 15,
            p_max_attempts: 1,
          },
        }),
        'Claim disposable job for restart test',
      )) as Array<{
        job_id: string
        storage_path: string
        attempt_count: number
      }>
      expect(claimRows).toHaveLength(1)
      expect(claimRows[0].storage_path).toBe(absent.path)
      expect(claimRows[0].attempt_count).toBe(1)

      await new Promise((resolve) => setTimeout(resolve, 15_250))
      const exhaustedConfig = {
        ...workerConfig,
        leaseSeconds: 15,
        maxAttempts: 1,
        requestTimeoutMs: 10_000,
      }
      const exhaustedWorker = createEvidenceCleanupWorker(exhaustedConfig)
      await expect(exhaustedWorker.runOnce()).resolves.toBe(0)

      const terminal = (await requireOk(
        await api(
          `/rest/v1/evidence_storage_deletion_queue?storage_path=eq.${encodeURIComponent(absent.path)}&select=status,attempt_count`,
        ),
        'Read terminal deletion job',
      )) as Array<{ status: string; attempt_count: number }>
      expect(terminal).toEqual([{ status: 'failed', attempt_count: 1 }])

      await requireOk(
        await api('/rest/v1/rpc/retry_evidence_storage_deletion_job', {
          method: 'POST',
          body: { p_job_id: claimRows[0].job_id },
        }),
        'Manually retry terminal job',
      )
      const restartedWorker = createEvidenceCleanupWorker({
        ...exhaustedConfig,
        maxAttempts: 4,
      })
      await expect(restartedWorker.runOnce()).resolves.toBe(1)

      const recovered = (await requireOk(
        await api(
          `/rest/v1/evidence_storage_deletion_queue?storage_path=eq.${encodeURIComponent(absent.path)}&select=status,attempt_count`,
        ),
        'Read recovered deletion job',
      )) as Array<{ status: string; attempt_count: number }>
      expect(recovered).toEqual([{ status: 'completed', attempt_count: 2 }])

      const history = (await requireOk(
        await api(
          `/rest/v1/evidence_storage_deletion_attempts?job_id=eq.${claimRows[0].job_id}&select=outcome&order=started_at.asc`,
        ),
        'Read attempt history',
      )) as Array<{ outcome: string }>
      expect(history.map((attempt) => attempt.outcome)).toEqual([
        'lease_expired',
        'manual_retry',
        'succeeded',
      ])
    },
    45_000,
  )
})
