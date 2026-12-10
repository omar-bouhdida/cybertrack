import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthPageLayout } from '../AuthPageLayout'
import { PasswordField } from '../PasswordField'
import { useAuth } from '../useAuth'

export function RegisterPage() {
  const { signUp, error: configurationError } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setIsSubmitting(true)
    try {
      const data = await signUp(email, password) as {
        session?: unknown
      } | null
      if (data?.session) {
        navigate('/', { replace: true })
      } else {
        setSuccess('Account created. Check your email if confirmation is required.')
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Registration failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthPageLayout
      eyebrow="Create workspace"
      title="Register"
      description="Create your personal cybersecurity learning workspace."
    >
      {(error || configurationError) && (
        <div role="alert" className="mb-4 rounded-lg border border-primary/20 bg-primary/[0.07] px-3 py-2.5 text-[11px] leading-5 text-red-200">
          {error || configurationError}
        </div>
      )}
      {success && (
        <div role="status" className="mb-4 rounded-lg border border-cyan/20 bg-cyan/[0.07] px-3 py-2.5 text-[11px] leading-5 text-cyan">
          {success}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="register-email" className="mb-2 block text-[11px] font-medium text-slate-300">
            Email
          </label>
          <input
            id="register-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#0b1321] px-3 text-sm text-slate-200 outline-none transition focus:border-cyan/40 focus:ring-1 focus:ring-cyan/30"
          />
        </div>
        <PasswordField
          id="register-password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
        />
        <PasswordField
          id="register-confirm-password"
          label="Confirm password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          autoComplete="new-password"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="h-11 w-full rounded-lg bg-primary text-[12px] font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-5 text-center text-[11px] text-muted-foreground">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-slate-200 hover:text-cyan">
          Sign in
        </Link>
      </p>
    </AuthPageLayout>
  )
}
