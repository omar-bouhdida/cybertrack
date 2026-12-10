import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from './useAuth'

export function PublicAuthRoute({ children }: { children: ReactNode }) {
  const { session, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div role="status" className="text-xs text-muted-foreground">
          Restoring session…
        </div>
      </div>
    )
  }

  return session ? <Navigate to="/" replace /> : children
}
