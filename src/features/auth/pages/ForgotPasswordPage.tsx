import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthPageLayout } from '../AuthPageLayout'
import { useAuth } from '../useAuth'

export function ForgotPasswordPage() {
  const { resetPassword, error: configurationError } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSuccess(false)
    setIsSubmitting(true)
    try {
      await resetPassword(email)
      setSuccess(true)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Password reset request failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthPageLayout
      eyebrow="Account recovery"
      title="Reset password"
      description="Receive a password reset link at your account email."
    >
      {(error || configurationError) && (
        <div role="alert" className="mb-4 rounded-lg border border-primary/20 bg-primary/[0.07] px-3 py-2.5 text-[11px] text-red-200">
          {error || configurationError}
        </div>
      )}
      {success && (
        <div role="status" className="mb-4 rounded-lg border border-cyan/20 bg-cyan/[0.07] px-3 py-2.5 text-[11px] leading-5 text-cyan">
          If the account exists, a password reset link has been sent.
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="forgot-email" className="mb-2 block text-[11px] font-medium text-slate-300">
            Email
          </label>
          <input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#0b1321] px-3 text-sm text-slate-200 outline-none focus:border-cyan/40 focus:ring-1 focus:ring-cyan/30"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="h-11 w-full rounded-lg bg-primary text-[12px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
      <p className="mt-5 text-center">
        <Link to="/login" className="text-[11px] font-medium text-slate-300 hover:text-cyan">
          Back to sign in
        </Link>
      </p>
    </AuthPageLayout>
  )
}
