import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { session, isLoading, error } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div role="status" className="rounded-xl border border-white/[0.07] bg-card px-5 py-4 text-xs text-muted-foreground">
          Restoring your workspace…
        </div>
      </div>
    )
  }

  if (!session) {
    return error ? (
      <Navigate to="/login" replace state={{ from: location.pathname, configurationError: error }} />
    ) : (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    )
  }

  return children
}
