import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { getSupabaseClient, SupabaseConfigurationError } from '@/lib/supabase'
import { createAuthService, AuthServiceError } from './authService'
import { createProfileRepository, ProfileRepositoryError } from './profileRepository'
import type { AuthState, Profile, ProfileUpdate } from './types'
import { AuthContext } from './AuthContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const activeUserId = useRef<string | null>(null)
  const profileRequest = useRef(0)
  const authEventReceived = useRef(false)
  const services = useMemo(() => {
    try {
      const supabase = getSupabaseClient()
      return {
        supabase,
        authService: createAuthService(supabase),
        profileRepository: createProfileRepository(supabase),
        configurationError: null,
      }
    } catch (caught) {
      return {
        supabase: null,
        authService: null,
        profileRepository: null,
        configurationError:
          caught instanceof SupabaseConfigurationError
            ? caught.message
            : 'Supabase could not be configured.',
      }
    }
  }, [])
  const [isLoading, setIsLoading] = useState(Boolean(services.supabase))
  const [error, setError] = useState<string | null>(
    services.configurationError,
  )

  const loadProfile = useCallback(
    async (authenticatedUser: User | null) => {
      const requestId = ++profileRequest.current
      if (!authenticatedUser || !services.profileRepository) {
        activeUserId.current = authenticatedUser?.id ?? null
        if (requestId === profileRequest.current) setProfile(null)
        return
      }
      activeUserId.current = authenticatedUser.id
      try {
        const loadedProfile =
          await services.profileRepository.fetchProfile(authenticatedUser.id)
        if (
          requestId === profileRequest.current &&
          activeUserId.current === authenticatedUser.id
        ) {
          setProfile(loadedProfile)
        }
      } catch (caught) {
        if (
          requestId === profileRequest.current &&
          activeUserId.current === authenticatedUser.id
        ) {
          setProfile(null)
          setError(
            caught instanceof ProfileRepositoryError
              ? caught.message
              : 'The profile could not be loaded.',
          )
        }
      }
    },
    [services.profileRepository],
  )

  useEffect(() => {
    if (!services.supabase) {
      return
    }

    let active = true
    const supabase = services.supabase

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return
      if (authEventReceived.current) {
        setIsLoading(false)
        return
      }
      const restoredSession = sessionError ? null : data.session
      activeUserId.current = restoredSession?.user.id ?? null
      setSession(restoredSession)
      setUser(restoredSession?.user ?? null)
      setError(sessionError?.message ?? null)
      setIsLoading(false)
      void loadProfile(restoredSession?.user ?? null)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      authEventReceived.current = true
      activeUserId.current = nextSession?.user.id ?? null
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      setError(null)
      setIsLoading(false)
      if (!nextSession) {
        ++profileRequest.current
        setProfile(null)
      } else {
        queueMicrotask(() => {
          if (active) void loadProfile(nextSession.user)
        })
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [loadProfile, services])

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!services.authService) {
        throw new AuthServiceError('Authentication is not configured.')
      }
      await services.authService.signIn(email, password)
    },
    [services.authService],
  )

  const signUp = useCallback(
    async (email: string, password: string) => {
      if (!services.authService) {
        throw new AuthServiceError('Authentication is not configured.')
      }
      return services.authService.signUp(email, password)
    },
    [services.authService],
  )

  const resetPassword = useCallback(
    async (email: string) => {
      if (!services.authService) {
        throw new AuthServiceError('Authentication is not configured.')
      }
      await services.authService.resetPassword(email)
    },
    [services.authService],
  )

  const updatePassword = useCallback(
    async (password: string) => {
      if (!services.authService) {
        throw new AuthServiceError('Authentication is not configured.')
      }
      await services.authService.updatePassword(password)
    },
    [services.authService],
  )

  const signOut = useCallback(async () => {
    if (!services.authService) {
      throw new AuthServiceError('Authentication is not configured.')
    }
    await services.authService.signOut()
  }, [services.authService])

  const refreshProfile = useCallback(async () => {
    await loadProfile(user)
  }, [loadProfile, user])

  const updateProfile = useCallback(
    async (update: ProfileUpdate) => {
      if (!user || !services.profileRepository) {
        throw new ProfileRepositoryError(
          'You must be signed in to update your profile.',
        )
      }
      try {
        const updatedProfile =
          await services.profileRepository.updateProfile(user.id, update)
        if (activeUserId.current === user.id) {
          setProfile(updatedProfile)
        }
      } catch (caught) {
        throw new ProfileRepositoryError(
          caught instanceof Error
            ? caught.message
            : 'The profile could not be updated.',
        )
      }
    },
    [services.profileRepository, user],
  )

  const value = useMemo<AuthState>(
    () => ({
      session,
      user,
      profile,
      isLoading,
      error,
      signIn,
      signUp,
      resetPassword,
      updatePassword,
      refreshProfile,
      updateProfile,
      signOut,
    }),
    [
      session,
      user,
      profile,
      isLoading,
      error,
      signIn,
      signUp,
      resetPassword,
      updatePassword,
      refreshProfile,
      updateProfile,
      signOut,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
