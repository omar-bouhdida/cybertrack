import { Buffer } from 'node:buffer'
import { describe, expect, it, vi } from 'vitest'
import {
  createEvidenceCleanupWorker,
  readCleanupConfig,
  runWorker,
  validateCleanupJob,
  type CleanupConfig,
  type CleanupJob,
  type WorkerLogger,
} from './evidence-cleanup-worker.js'

const serviceRoleKey = [
  'header',
  Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url'),
  'signature',
].join('.')

const job: CleanupJob = {
  job_id: 'a7d98326-636f-4f4a-9cdb-4ab15206a294',
  user_id: 'a7d98326-636f-4f4a-9cdb-4ab15206a294',
  bucket_id: 'cybertrack-evidence',
  storage_path:
    'a7d98326-636f-4f4a-9cdb-4ab15206a294/missions/day-001/report.txt',
  attempt_id: 'f6c41d6a-62ca-4c40-8cd2-10e0c267305e',
  claim_token: 'a97c4b96-a171-4f67-b5f1-8c8a9bf352f7',
  attempt_count: 1,
  retry_generation: 0,
}

const config: CleanupConfig = {
  supabaseUrl: 'http://127.0.0.1:54321',
  serviceRoleKey,
  batchSize: 10,
  maxAttempts: 4,
  leaseSeconds: 120,
  baseDelaySeconds: 5,
  maxDelaySeconds: 3600,
  pollIntervalMs: 30_000,
  requestTimeoutMs: 20_000,
}

interface FakeApiOptions {
  claim?: CleanupJob[] | (() => CleanupJob[])
  storageStatuses?: number[]
  storageMessages?: string[]
  storageNetworkFailure?: boolean
  storageErrorCode?: string
  completeStatus?: number
  failStatus?: number
  failResponse?: string
}

function fakeApi(options: FakeApiOptions = {}) {
  const calls: Array<{ path: string; init?: RequestInit }> = []
  let storageIndex = 0
  const fetcher = vi.fn(async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input))
    calls.push({ path: url.pathname, init })
    if (url.pathname.endsWith('/claim_evidence_storage_deletion_jobs')) {
      const jobs =
        typeof options.claim === 'function'
          ? options.claim()
          : (options.claim ?? [job])
      return Response.json(jobs)
    }
    if (url.pathname.startsWith('/storage/v1/object/')) {
      if (options.storageNetworkFailure) {
        throw new TypeError('simulated network interruption')
      }
      const status = options.storageStatuses?.[storageIndex++] ?? 200
      return status === 204
        ? new Response(null, { status })
        : Response.json(
            status >= 400
              ? {
                  code: options.storageErrorCode,
                  message: options.storageMessages?.[storageIndex - 1] ??
                    (status === 404 ? 'Object not found' : 'Storage request failed'),
                }
              : {},
            { status },
          )
    }
    if (url.pathname.endsWith('/complete_evidence_storage_deletion_job')) {
      return options.completeStatus && options.completeStatus >= 400
        ? Response.json({}, { status: options.completeStatus })
        : new Response(null, { status: 204 })
    }
    if (url.pathname.endsWith('/fail_evidence_storage_deletion_job')) {
      return options.failStatus && options.failStatus >= 400
        ? Response.json({}, { status: options.failStatus })
        : Response.json(options.failResponse ?? 'pending')
    }
    throw new Error(`Unexpected request: ${url.pathname}`)
  })

  const logger: WorkerLogger = {
    info: vi.fn(),
    error: vi.fn(),
  }
  const worker = createEvidenceCleanupWorker(config, {
    fetch: fetcher as typeof fetch,
    logger,
  })
  return { calls, fetcher, logger, worker }
}

function requestBody(call: { init?: RequestInit }): Record<string, unknown> {
  return JSON.parse(String(call.init?.body)) as Record<string, unknown>
}

describe('evidence cleanup worker', () => {
  it('deletes the intended object and completes the claimed job', async () => {
    const api = fakeApi()

    await expect(api.worker.runOnce()).resolves.toBe(1)

    const storageCall = api.calls.find((call) =>
      call.path.startsWith('/storage/v1/object/'),
    )
    expect(storageCall?.path).toBe(
      '/storage/v1/object/cybertrack-evidence',
    )
    expect(requestBody(storageCall!)).toEqual({ prefixes: [job.storage_path] })
    expect(
      api.calls.some((call) =>
        call.path.endsWith('/complete_evidence_storage_deletion_job'),
      ),
    ).toBe(true)
    expect(
      api.calls.some((call) =>
        call.path.endsWith('/fail_evidence_storage_deletion_job'),
      ),
    ).toBe(false)
  })

  it('treats a confirmed missing Storage object as successful deletion', async () => {
    const api = fakeApi({ storageStatuses: [404] })

    await expect(api.worker.runOnce()).resolves.toBe(1)
    expect(
      api.calls.some((call) =>
        call.path.endsWith('/complete_evidence_storage_deletion_job'),
      ),
    ).toBe(true)
  })

  it('does not treat a missing bucket or route as an absent object', async () => {
    const api = fakeApi({
      storageStatuses: [404],
      storageMessages: ['Bucket not found'],
      storageErrorCode: 'not_found',
    })

    await expect(api.worker.runOnce()).resolves.toBe(1)

    const failureCall = api.calls.find((call) =>
      call.path.endsWith('/fail_evidence_storage_deletion_job'),
    )
    expect(requestBody(failureCall!)).toMatchObject({
      p_retryable: false,
      p_error_code: 'not_found',
    })
    expect(
      api.calls.some((call) =>
        call.path.endsWith('/complete_evidence_storage_deletion_job'),
      ),
    ).toBe(false)
  })

  it('schedules a retry for transient Storage failures', async () => {
    const api = fakeApi({ storageStatuses: [503] })

    await expect(api.worker.runOnce()).resolves.toBe(1)

    const failureCall = api.calls.find((call) =>
      call.path.endsWith('/fail_evidence_storage_deletion_job'),
    )
    expect(requestBody(failureCall!)).toMatchObject({
      p_retryable: true,
      p_max_attempts: config.maxAttempts,
      p_job_id: job.job_id,
      p_claim_token: job.claim_token,
    })
  })

  it('schedules a retry when the Storage request loses its network connection', async () => {
    const api = fakeApi({ storageNetworkFailure: true })

    await expect(api.worker.runOnce()).resolves.toBe(1)

    const failureCall = api.calls.find((call) =>
      call.path.endsWith('/fail_evidence_storage_deletion_job'),
    )
    expect(requestBody(failureCall!)).toMatchObject({
      p_retryable: true,
      p_error_code: 'network_error',
    })
  })

  it('marks permission failures as non-retryable', async () => {
    const api = fakeApi({ storageStatuses: [403] })

    await expect(api.worker.runOnce()).resolves.toBe(1)

    const failureCall = api.calls.find((call) =>
      call.path.endsWith('/fail_evidence_storage_deletion_job'),
    )
    expect(requestBody(failureCall!)).toMatchObject({
      p_retryable: false,
      p_error_code: 'http_403',
    })
  })

  it('does not call Storage for a malformed or cross-owner path', async () => {
    const api = fakeApi({
      claim: [{ ...job, storage_path: 'another-user/missions/day-001/file.txt' }],
    })

    await expect(api.worker.runOnce()).resolves.toBe(1)

    expect(
      api.calls.some((call) => call.path.startsWith('/storage/v1/object/')),
    ).toBe(false)
    const failureCall = api.calls.find((call) =>
      call.path.endsWith('/fail_evidence_storage_deletion_job'),
    )
    expect(requestBody(failureCall!)).toMatchObject({
      p_retryable: false,
      p_error_code: 'invalid_job',
    })
  })

  it('rejects an unexpected bucket before calling Storage', async () => {
    const api = fakeApi({ claim: [{ ...job, bucket_id: 'another-bucket' }] })

    await expect(api.worker.runOnce()).resolves.toBe(1)

    expect(
      api.calls.some((call) => call.path.startsWith('/storage/v1/object/')),
    ).toBe(false)
    const failureCall = api.calls.find((call) =>
      call.path.endsWith('/fail_evidence_storage_deletion_job'),
    )
    expect(requestBody(failureCall!)).toMatchObject({
      p_retryable: false,
      p_error_code: 'invalid_job',
    })
  })

  it('leaves referenced paths untouched because the claim RPC returns no eligible job', async () => {
    const api = fakeApi({ claim: [] })

    await expect(api.worker.runOnce()).resolves.toBe(0)

    expect(api.calls).toHaveLength(1)
    expect(api.calls[0].path).toContain(
      '/claim_evidence_storage_deletion_jobs',
    )
  })

  it('does not mark a job complete when the database finalization fails', async () => {
    const api = fakeApi({ completeStatus: 500 })

    await expect(api.worker.runOnce()).rejects.toThrow(
      '1 evidence deletion job(s) could not be finalized.',
    )
    expect(
      api.calls.some((call) =>
        call.path.endsWith('/fail_evidence_storage_deletion_job'),
      ),
    ).toBe(false)
  })

  it('recovers after a restart by treating an already-removed object as absent', async () => {
    let claims = 0
    const api = fakeApi({
      claim: () => (claims++ === 0 ? [job] : [job]),
      completeStatus: 500,
      storageStatuses: [200, 404],
    })

    await expect(api.worker.runOnce()).rejects.toThrow()
    api.calls.length = 0
    const fetcher = vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      api.calls.push({ path: url.pathname, init })
      if (url.pathname.endsWith('/claim_evidence_storage_deletion_jobs')) {
        return Response.json([job])
      }
      if (url.pathname.startsWith('/storage/v1/object/')) {
        return Response.json(
          { message: 'Object not found' },
          { status: 404 },
        )
      }
      if (url.pathname.endsWith('/complete_evidence_storage_deletion_job')) {
        return new Response(null, { status: 204 })
      }
      throw new Error(`Unexpected request: ${url.pathname}`)
    })
    const recoveredWorker = createEvidenceCleanupWorker(config, {
      fetch: fetcher as typeof fetch,
      logger: api.logger,
    })

    await expect(recoveredWorker.runOnce()).resolves.toBe(1)
    expect(
      api.calls.some((call) =>
        call.path.endsWith('/complete_evidence_storage_deletion_job'),
      ),
    ).toBe(true)
  })

  it('permits only a local Supabase endpoint and a service-role key', () => {
    expect(
      () =>
        readCleanupConfig({
        SUPABASE_URL: 'https://example.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey,
        }),
    ).toThrow(/local Supabase API/u)
    expect(
      () =>
        readCleanupConfig({
        SUPABASE_URL: 'http://127.0.0.1:54321',
        SUPABASE_SERVICE_ROLE_KEY: 'not-a-jwt',
        }),
    ).toThrow(/service_role JWT/u)
  })

  it('rejects unsafe path segments', () => {
    expect(
      validateCleanupJob({
        ...job,
        storage_path:
          'a7d98326-636f-4f4a-9cdb-4ab15206a294/missions/../private.txt',
      }),
    ).not.toBeNull()
  })

  it('accepts nested storage filenames allowed by the evidence path prefix', () => {
    expect(
      validateCleanupJob({
        ...job,
        storage_path: `${job.user_id}/missions/day-001/archive/report.txt`,
      }),
    ).toBeNull()
  })

  it('reports healthy heartbeat and finishes active work before graceful shutdown', async () => {
    const controller = new AbortController()
    const logger: WorkerLogger = {
      info: vi.fn(),
      error: vi.fn(),
    }
    const runOnce = vi.fn(async () => {
      controller.abort()
      return 0
    })

    await runWorker({ runOnce }, config, {
      logger,
      signal: controller.signal,
    })

    expect(runOnce).toHaveBeenCalledTimes(1)
    expect(logger.info).toHaveBeenCalledWith('evidence_worker_heartbeat', {
      status: 'healthy',
      processed: 0,
    })
  })
})
