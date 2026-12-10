import { Buffer } from 'node:buffer'
import { pathToFileURL } from 'node:url'

export interface CleanupJob {
  job_id: string
  user_id: string
  bucket_id: string
  storage_path: string
  attempt_id: string
  claim_token: string
  attempt_count: number
  retry_generation: number
}

export interface CleanupConfig {
  supabaseUrl: string
  serviceRoleKey: string
  batchSize: number
  maxAttempts: number
  leaseSeconds: number
  baseDelaySeconds: number
  maxDelaySeconds: number
  pollIntervalMs: number
  requestTimeoutMs: number
}

export interface WorkerLogger {
  info(event: string, fields?: Record<string, unknown>): void
  error(event: string, fields?: Record<string, unknown>): void
}

type Fetch = typeof globalThis.fetch

class SupabaseRequestError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly errorCode: string,
    readonly missingObject = false,
  ) {
    super(message)
    this.name = 'SupabaseRequestError'
  }

  get retryable(): boolean {
    return (
      this.status === null ||
      this.status === 408 ||
      this.status === 425 ||
      this.status === 429 ||
      (this.status !== null && this.status >= 500)
    )
  }
}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function isLocalSupabaseUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (
      url.protocol === 'http:' &&
      (url.hostname === 'localhost' || url.hostname === '127.0.0.1') &&
      url.username === '' &&
      url.password === '' &&
      (url.pathname === '' || url.pathname === '/') &&
      url.search === '' &&
      url.hash === ''
    )
  } catch {
    return false
  }
}

function hasServiceRoleClaim(key: string): boolean {
  const parts = key.split('.')
  if (parts.length !== 3) return false

  try {
    const payload = JSON.parse(
      Buffer.from(parts[1], 'base64url').toString('utf8'),
    ) as { role?: unknown }
    return payload.role === 'service_role'
  } catch {
    return false
  }
}

function readInteger(
  env: NodeJS.ProcessEnv,
  name: string,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  const raw = env[name]
  if (raw === undefined || raw.trim() === '') return fallback
  const value = Number(raw)
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new Error(`${name} must be an integer from ${minimum} to ${maximum}.`)
  }
  return value
}

export function readCleanupConfig(env = process.env): CleanupConfig {
  const supabaseUrl = env.SUPABASE_URL?.trim().replace(/\/+$/, '')
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim()

  if (!supabaseUrl || !isLocalSupabaseUrl(supabaseUrl)) {
    throw new Error(
      'SUPABASE_URL must point to the local Supabase API at http://localhost or http://127.0.0.1.',
    )
  }
  if (!serviceRoleKey || !hasServiceRoleClaim(serviceRoleKey)) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY must be a valid local service_role JWT.',
    )
  }

  const leaseSeconds = readInteger(env, 'EVIDENCE_WORKER_LEASE_SECONDS', 120, 15, 3600)
  const requestTimeoutMs = readInteger(
    env,
    'EVIDENCE_WORKER_REQUEST_TIMEOUT_MS',
    20_000,
    1000,
    60_000,
  )
  if (requestTimeoutMs >= leaseSeconds * 1000) {
    throw new Error(
      'EVIDENCE_WORKER_REQUEST_TIMEOUT_MS must be shorter than the job lease.',
    )
  }

  const baseDelaySeconds = readInteger(
    env,
    'EVIDENCE_WORKER_BASE_DELAY_SECONDS',
    5,
    1,
    3600,
  )

  return {
    supabaseUrl,
    serviceRoleKey,
    batchSize: readInteger(env, 'EVIDENCE_WORKER_BATCH_SIZE', 10, 1, 100),
    maxAttempts: readInteger(env, 'EVIDENCE_WORKER_MAX_ATTEMPTS', 8, 1, 100),
    leaseSeconds,
    baseDelaySeconds,
    maxDelaySeconds: readInteger(
      env,
      'EVIDENCE_WORKER_MAX_DELAY_SECONDS',
      3600,
      baseDelaySeconds,
      86_400,
    ),
    pollIntervalMs: readInteger(
      env,
      'EVIDENCE_WORKER_POLL_INTERVAL_MS',
      30_000,
      250,
      600_000,
    ),
    requestTimeoutMs,
  }
}

export function validateCleanupJob(job: CleanupJob): string | null {
  if (!uuidPattern.test(job.job_id) || !uuidPattern.test(job.user_id)) {
    return 'Job or owner identifier is not a valid UUID.'
  }
  if (!uuidPattern.test(job.claim_token) || !uuidPattern.test(job.attempt_id)) {
    return 'Job claim identifiers are not valid UUIDs.'
  }
  if (job.bucket_id !== 'cybertrack-evidence') {
    return 'Job targets an unexpected Storage bucket.'
  }
  if (
    !Number.isInteger(job.attempt_count) ||
    job.attempt_count < 1 ||
    !Number.isInteger(job.retry_generation) ||
    job.retry_generation < 0
  ) {
    return 'Job attempt counters are invalid.'
  }

  const path = job.storage_path
  if (typeof path !== 'string' || path.length > 1024) {
    return 'Storage path is missing or too long.'
  }

  const segments = path.split('/')
  if (
    segments.length < 4 ||
    segments[0].toLowerCase() !== job.user_id.toLowerCase() ||
    !['missions', 'projects'].includes(segments[1]) ||
    segments.some(
      (segment) =>
        !segment ||
        segment === '.' ||
        segment === '..' ||
        /[%\\]/u.test(segment) ||
        [...segment].some((character) => {
          const code = character.charCodeAt(0)
          return code < 32 || code === 127
        }),
    )
  ) {
    return 'Storage path does not match the evidence ownership layout.'
  }

  const [ownerId, kind, recordId] = segments
  if (
    !uuidPattern.test(ownerId) ||
    (kind === 'projects' && !uuidPattern.test(recordId)) ||
    segments.slice(3).some((segment) => segment.length > 255)
  ) {
    return 'Storage path contains an invalid evidence identifier or filename.'
  }

  return null
}

function createLogger(): WorkerLogger {
  return {
    info(event, fields = {}) {
      console.log(JSON.stringify({ level: 'info', event, ...fields }))
    },
    error(event, fields = {}) {
      console.error(JSON.stringify({ level: 'error', event, ...fields }))
    },
  }
}

function safeError(error: unknown): { code: string; message: string } {
  if (error instanceof SupabaseRequestError) {
    return {
      code: error.errorCode,
      message: error.message.slice(0, 1000),
    }
  }
  if (error instanceof Error && error.name === 'AbortError') {
    return { code: 'request_timeout', message: 'Supabase request timed out.' }
  }
  return {
    code: 'network_error',
    message:
      error instanceof Error
        ? error.message.slice(0, 1000)
        : 'Unknown network error.',
  }
}

export function createEvidenceCleanupWorker(
  config: CleanupConfig,
  options: { fetch?: Fetch; logger?: WorkerLogger } = {},
) {
  const fetchImpl = options.fetch ?? globalThis.fetch
  const logger = options.logger ?? createLogger()

  async function request(
    endpoint: string,
    method: 'POST' | 'DELETE',
    body: unknown,
  ): Promise<unknown> {
    const controller = new AbortController()
    const timeout = setTimeout(
      () => controller.abort(),
      config.requestTimeoutMs,
    )
    let response: Response
    let responseText: string
    try {
      response = await fetchImpl(`${config.supabaseUrl}${endpoint}`, {
        method,
        headers: {
          apikey: config.serviceRoleKey,
          Authorization: `Bearer ${config.serviceRoleKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      })
      responseText = await response.text()
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new SupabaseRequestError(
          'Supabase request timed out.',
          null,
          'request_timeout',
        )
      }
      throw new SupabaseRequestError(
        'Could not reach the local Supabase API.',
        null,
        'network_error',
      )
    } finally {
      clearTimeout(timeout)
    }

    if (!response.ok) {
      let errorCode = `http_${response.status}`
      let missingObject = false
      try {
        const detail = JSON.parse(responseText) as {
          code?: unknown
          error?: unknown
          message?: unknown
        }
        if (
          typeof detail.code === 'string' &&
          /^[a-zA-Z0-9_-]{1,100}$/u.test(detail.code)
        ) {
          errorCode = detail.code
        } else if (
          typeof detail.error === 'string' &&
          /^[a-zA-Z0-9_-]{1,100}$/u.test(detail.error)
        ) {
          errorCode = detail.error
        }
        missingObject =
          response.status === 404 &&
          typeof detail.message === 'string' &&
          detail.message.toLowerCase() === 'object not found'
      } catch {
        // Keep the HTTP status as the diagnostic when the API did not return JSON.
      }
      throw new SupabaseRequestError(
        `Local Supabase API returned HTTP ${response.status}.`,
        response.status,
        errorCode,
        missingObject,
      )
    }
    if (!responseText) return null

    try {
      return JSON.parse(responseText) as unknown
    } catch {
      throw new SupabaseRequestError(
        'Local Supabase API returned an invalid JSON response.',
        response.status,
        'invalid_json',
      )
    }
  }

  function rpc<T>(name: string, body: Record<string, unknown>): Promise<T> {
    return request(`/rest/v1/rpc/${name}`, 'POST', body) as Promise<T>
  }

  async function recordFailure(
    job: CleanupJob,
    error: unknown,
    retryable: boolean,
  ): Promise<void> {
    const diagnostic = safeError(error)
    const status = await rpc<string>('fail_evidence_storage_deletion_job', {
      p_job_id: job.job_id,
      p_claim_token: job.claim_token,
      p_error_code: diagnostic.code,
      p_error_message: diagnostic.message,
      p_retryable: retryable,
      p_max_attempts: config.maxAttempts,
      p_base_delay_seconds: config.baseDelaySeconds,
      p_max_delay_seconds: config.maxDelaySeconds,
    })
    logger.error('evidence_deletion_failed', {
      jobId: job.job_id,
      attempt: job.attempt_count,
      errorCode: diagnostic.code,
      status,
      retryable,
    })
  }

  async function processJob(job: CleanupJob): Promise<void> {
    const invalidReason = validateCleanupJob(job)
    if (invalidReason) {
      await recordFailure(
        job,
        new SupabaseRequestError(invalidReason, 400, 'invalid_job'),
        false,
      )
      return
    }

    try {
      await request(
        `/storage/v1/object/${encodeURIComponent(job.bucket_id)}`,
        'DELETE',
        { prefixes: [job.storage_path] },
      )
    } catch (error) {
      if (
        !(error instanceof SupabaseRequestError) ||
        !error.missingObject
      ) {
        const retryable =
          error instanceof SupabaseRequestError ? error.retryable : true
        await recordFailure(job, error, retryable)
        return
      }
      logger.info('evidence_object_already_absent', {
        jobId: job.job_id,
        attempt: job.attempt_count,
      })
    }

    await rpc('complete_evidence_storage_deletion_job', {
      p_job_id: job.job_id,
      p_claim_token: job.claim_token,
    })
    logger.info('evidence_deletion_completed', {
      jobId: job.job_id,
      attempt: job.attempt_count,
    })
  }

  async function runOnce(): Promise<number> {
    const jobs = await rpc<CleanupJob[]>(
      'claim_evidence_storage_deletion_jobs',
      {
        p_batch_size: config.batchSize,
        p_lease_seconds: config.leaseSeconds,
        p_max_attempts: config.maxAttempts,
      },
    )
    if (!Array.isArray(jobs)) {
      throw new Error('Claim RPC returned an invalid job list.')
    }
    if (jobs.length === 0) return 0

    const results = await Promise.allSettled(jobs.map(processJob))
    const failures = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    )
    if (failures.length > 0) {
      logger.error('evidence_deletion_batch_incomplete', {
        claimed: jobs.length,
        failedToFinalize: failures.length,
      })
      throw new AggregateError(
        failures.map((failure) => failure.reason),
        `${failures.length} evidence deletion job(s) could not be finalized.`,
      )
    }
    return jobs.length
  }

  return { runOnce }
}

function delay(milliseconds: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve()
  return new Promise((resolve) => {
    const timer = setTimeout(finish, milliseconds)
    signal.addEventListener('abort', finish, { once: true })
    function finish() {
      clearTimeout(timer)
      signal.removeEventListener('abort', finish)
      resolve()
    }
  })
}

export async function runWorker(
  worker: Pick<ReturnType<typeof createEvidenceCleanupWorker>, 'runOnce'>,
  config: CleanupConfig,
  options: {
    once?: boolean
    logger?: WorkerLogger
    signal?: AbortSignal
  } = {},
): Promise<void> {
  const logger = options.logger ?? createLogger()
  const signal = options.signal ?? new AbortController().signal

  do {
    try {
      const processed = await worker.runOnce()
      logger.info('evidence_worker_heartbeat', {
        status: 'healthy',
        processed,
      })
    } catch (error) {
      logger.error('evidence_deletion_poll_failed', {
        status: 'degraded',
        message:
          error instanceof Error
            ? error.message.slice(0, 1000)
            : 'Unknown worker failure.',
      })
      if (options.once) throw error
    }
    if (options.once || signal.aborted) return
    await delay(config.pollIntervalMs, signal)
  } while (!signal.aborted)
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  if (args.some((arg) => arg !== '--once')) {
    throw new Error('Supported argument: --once.')
  }

  const config = readCleanupConfig()
  const logger = createLogger()
  const worker = createEvidenceCleanupWorker(config, { logger })
  const controller = new AbortController()
  const requestShutdown = (signalName: string) => {
    logger.info('evidence_worker_shutdown_requested', { signal: signalName })
    controller.abort()
  }
  process.once('SIGINT', () => requestShutdown('SIGINT'))
  process.once('SIGTERM', () => requestShutdown('SIGTERM'))

  logger.info('evidence_worker_started', {
    batchSize: config.batchSize,
    maxAttempts: config.maxAttempts,
    pollIntervalMs: config.pollIntervalMs,
  })
  await runWorker(worker, config, {
    once: args.includes('--once'),
    logger,
    signal: controller.signal,
  })
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error: unknown) => {
    console.error(
      JSON.stringify({
        level: 'error',
        event: 'evidence_worker_stopped',
        message:
          error instanceof Error ? error.message.slice(0, 1000) : 'Unknown error.',
      }),
    )
    process.exitCode = 1
  })
}
