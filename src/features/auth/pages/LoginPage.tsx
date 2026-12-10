import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthPageLayout } from '../AuthPageLayout'
import { PasswordField } from '../PasswordField'
import { useAuth } from '../useAuth'

export function LoginPage() {
  const { signIn, error: configurationError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(
    (location.state as { configurationError?: string } | null)?.configurationError ??
      '',
  )
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      await signIn(email, password)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from && from !== '/login' ? from : '/', { replace: true })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Login failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthPageLayout
      eyebrow="Secure access"
      title="Sign in"
      description="Access your personal cybersecurity workspace."
    >
      {(error || configurationError) && (
        <div role="alert" className="mb-4 rounded-lg border border-primary/20 bg-primary/[0.07] px-3 py-2.5 text-[11px] leading-5 text-red-200">
          {error || configurationError}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-2 block text-[11px] font-medium text-slate-300">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#0b1321] px-3 text-sm text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-cyan/40 focus:ring-1 focus:ring-cyan/30"
          />
        </div>
        <PasswordField
          id="login-password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />
        <div className="text-right">
          <Link to="/forgot-password" className="text-[11px] font-medium text-cyan hover:text-cyan/80">
            Forgot password?
          </Link>
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="h-11 w-full rounded-lg bg-primary text-[12px] font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="mt-5 text-center text-[11px] text-muted-foreground">
        New to Cybertrack?{' '}
        <Link to="/register" className="font-medium text-slate-200 hover:text-cyan">
          Create an account
        </Link>
      </p>
    </AuthPageLayout>
  )
}
