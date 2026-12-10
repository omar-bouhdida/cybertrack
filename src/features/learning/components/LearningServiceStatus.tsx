import { Link } from 'react-router-dom'
import type {
  LearningServiceLifecycle,
  LearningConnectionState,
} from '@/features/learning/types'

export function LearningServiceStatus({
  lifecycle,
  connection,
  error,
  retry,
}: {
  lifecycle: LearningServiceLifecycle
  connection: LearningConnectionState
  error: string | null
  retry: () => void
}) {
  if (lifecycle === 'loading') {
    return (
      <section role="status" className="rounded-xl border border-white/[0.07] bg-card p-5 text-xs text-muted-foreground">
        Loading saved mission progress…
      </section>
    )
  }

  if (
    lifecycle === 'error' ||
    connection === 'offline' ||
    connection === 'authentication_error'
  ) {
    const message =
      error ??
      (connection === 'authentication_error'
        ? 'Your authentication session is no longer valid. Sign in again to continue.'
        : 'Learning progress could not be loaded.')

    return (
      <section
        role="alert"
        className="rounded-xl border border-primary/20 bg-primary/[0.07] p-5 text-xs text-red-100"
      >
        <p>{message}</p>
        {connection === 'authentication_error' ? (
          <Link
            to="/login"
            className="mt-3 inline-flex h-8 items-center rounded-md border border-white/[0.12] px-3 font-medium text-slate-100"
          >
            Sign in again
          </Link>
        ) : (
          <button
            type="button"
            onClick={retry}
            className="mt-3 h-8 rounded-md border border-white/[0.12] px-3 font-medium text-slate-100 hover:bg-white/[0.04]"
          >
            Retry loading progress
          </button>
        )}
      </section>
    )
  }

  return null
}
