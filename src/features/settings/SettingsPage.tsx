import { useState, type FormEvent } from 'react'
import { PageHeading } from '@/components/ui/PageHeading'
import { useAuth } from '@/features/auth/useAuth'
import type { Profile, ProfileUpdate } from '@/features/auth/types'

export function SettingsPage() {
  const { profile, user, refreshProfile, updateProfile } = useAuth()
  if (!profile) {
    return (
      <>
        <PageHeading
          eyebrow="System"
          title="Settings"
          description="Manage your account profile and personal workspace information."
        />
        <ProfileUnavailable userEmail={user?.email ?? 'Unknown user'} />
      </>
    )
  }
  return (
    <ProfileForm
      key={profile.id}
      profile={profile}
      userEmail={user?.email ?? 'Unknown user'}
      refreshProfile={refreshProfile}
      updateProfile={updateProfile}
    />
  )
}

function ProfileUnavailable({ userEmail }: { userEmail: string }) {
  return (
    <section className="grid max-w-3xl gap-5 rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6">
      <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Account</p>
        <p className="mt-2 text-sm font-medium text-slate-200">{userEmail}</p>
      </div>
      <div className="rounded-lg border border-white/[0.07] px-3 py-2.5 text-[11px] text-muted-foreground">
        Your profile is not available yet. It should be created automatically by the Auth registration trigger.
      </div>
    </section>
  )
}

function ProfileForm({
  profile,
  userEmail,
  refreshProfile,
  updateProfile,
}: {
  profile: Profile
  userEmail: string
  refreshProfile: () => Promise<void>
  updateProfile: (update: ProfileUpdate) => Promise<void>
}) {
  const [username, setUsername] = useState(profile.username ?? '')
  const [fullName, setFullName] = useState(profile.full_name ?? '')
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? '')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (username && !/^[A-Za-z0-9_]{3,32}$/.test(username)) {
      setError('Username must be 3–32 characters using letters, numbers, or underscores.')
      return
    }
    if (fullName.length > 120) {
      setError('Full name must be 120 characters or fewer.')
      return
    }
    if (avatarUrl) {
      try {
        const url = new URL(avatarUrl)
        if (url.protocol !== 'http:' && url.protocol !== 'https:') {
          throw new Error('Invalid protocol')
        }
      } catch {
        setError('Avatar URL must be a valid HTTP or HTTPS URL.')
        return
      }
    }

    setIsSubmitting(true)
    try {
      await updateProfile({
        username: username.trim() || null,
        full_name: fullName.trim() || null,
        avatar_url: avatarUrl.trim() || null,
      })
      setSuccess('Profile updated.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Profile update failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleRefresh() {
    setError('')
    setSuccess('')
    try {
      await refreshProfile()
      setSuccess('Profile refreshed.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Profile refresh failed.')
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="System"
        title="Settings"
        description="Manage your account profile and personal workspace information."
      />
      <section className="grid max-w-3xl gap-5 rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6">
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Account</p>
          <p className="mt-2 text-sm font-medium text-slate-200">{userEmail}</p>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-primary/20 bg-primary/[0.07] px-3 py-2.5 text-[11px] text-red-200">
            {error}
          </div>
        )}
        {success && (
          <div role="status" className="rounded-lg border border-cyan/20 bg-cyan/[0.07] px-3 py-2.5 text-[11px] text-cyan">
            {success}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="profile-username" className="mb-2 block text-[11px] font-medium text-slate-300">
              Username
            </label>
            <input id="profile-username" value={username} onChange={(event) => setUsername(event.target.value)} maxLength={32} className="h-10 w-full rounded-lg border border-white/[0.09] bg-[#0b1321] px-3 text-xs text-slate-200 outline-none focus:border-cyan/40" />
          </div>
          <div>
            <label htmlFor="profile-full-name" className="mb-2 block text-[11px] font-medium text-slate-300">
              Full name
            </label>
            <input id="profile-full-name" value={fullName} onChange={(event) => setFullName(event.target.value)} maxLength={120} className="h-10 w-full rounded-lg border border-white/[0.09] bg-[#0b1321] px-3 text-xs text-slate-200 outline-none focus:border-cyan/40" />
          </div>
          <div>
            <label htmlFor="profile-avatar" className="mb-2 block text-[11px] font-medium text-slate-300">
              Avatar URL
            </label>
            <input id="profile-avatar" type="url" value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} className="h-10 w-full rounded-lg border border-white/[0.09] bg-[#0b1321] px-3 text-xs text-slate-200 outline-none focus:border-cyan/40" />
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={isSubmitting} className="h-10 rounded-lg bg-primary px-4 text-[11px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
              {isSubmitting ? 'Saving…' : 'Save profile'}
            </button>
            <button type="button" onClick={() => void handleRefresh()} className="h-10 rounded-lg border border-white/[0.09] px-4 text-[11px] font-medium text-slate-300 hover:bg-white/[0.04]">
              Refresh profile
            </button>
          </div>
        </form>
      </section>
    </>
  )
}
