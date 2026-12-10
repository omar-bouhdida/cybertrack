import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthPageLayout } from '../AuthPageLayout'
import { PasswordField } from '../PasswordField'
import { useAuth } from '../useAuth'

export function ResetPasswordPage() {
  const { session, isLoading, updatePassword } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setIsSubmitting(true)
    try {
      await updatePassword(password)
      navigate('/', { replace: true })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Password update failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <AuthPageLayout eyebrow="Account recovery" title="Restoring reset session" description="Please wait.">
        <div role="status" className="text-xs text-muted-foreground">Checking reset link…</div>
      </AuthPageLayout>
    )
  }

  if (!session) {
    return (
      <AuthPageLayout
        eyebrow="Account recovery"
        title="Reset link unavailable"
        description="The reset link is missing, expired, or has already been used."
      >
        <Link to="/forgot-password" className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary text-[12px] font-semibold text-white">
          Request a new link
        </Link>
      </AuthPageLayout>
    )
  }

  return (
    <AuthPageLayout
      eyebrow="Account recovery"
      title="Choose a new password"
      description="Use at least six characters for your new password."
    >
      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-primary/20 bg-primary/[0.07] px-3 py-2.5 text-[11px] text-red-200">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <PasswordField id="reset-password" label="New password" value={password} onChange={setPassword} autoComplete="new-password" />
        <PasswordField id="reset-confirm-password" label="Confirm new password" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" />
        <button type="submit" disabled={isSubmitting} className="h-11 w-full rounded-lg bg-primary text-[12px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">
          {isSubmitting ? 'Updating…' : 'Update password'}
        </button>
      </form>
    </AuthPageLayout>
  )
}
