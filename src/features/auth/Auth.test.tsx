import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { AuthContext } from './AuthContext'
import { ProtectedRoute } from './ProtectedRoute'
import { createAuthService } from './authService'
import { createProfileRepository } from './profileRepository'
import type { AuthState, Profile } from './types'

function authValue(overrides: Partial<AuthState> = {}): AuthState {
  return {
    session: null,
    user: null,
    profile: null,
    isLoading: false,
    error: null,
    signIn: async () => undefined,
    signUp: async () => undefined,
    resetPassword: async () => undefined,
    updatePassword: async () => undefined,
    refreshProfile: async () => undefined,
    updateProfile: async () => undefined,
    signOut: async () => undefined,
    ...overrides,
  }
}

describe('authentication architecture', () => {
  it('redirects an unauthenticated session from a protected route', () => {
    render(
      <AuthContext.Provider value={authValue()}>
        <MemoryRouter initialEntries={['/missions']}>
          <Routes>
            <Route
              path="/missions"
              element={
                <ProtectedRoute>
                  <div>Protected content</div>
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<div>Login page</div>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByText('Login page')).toBeInTheDocument()
  })

  it('does not flash protected content while restoring a session', () => {
    render(
      <AuthContext.Provider value={authValue({ isLoading: true })}>
        <MemoryRouter initialEntries={['/missions']}>
          <Routes>
            <Route
              path="/missions"
              element={
                <ProtectedRoute>
                  <div>Protected content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      'Restoring your workspace',
    )
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument()
  })

  it('uses the existing profile trigger instead of inserting a profile', async () => {
    let updatePayload: unknown
    const chain = {
      update(payload: unknown) {
        updatePayload = payload
        return chain
      },
      eq(column: string, value: string) {
        expect(column).toBe('id')
        expect(value).toBe('user-1')
        return chain
      },
      select() {
        return chain
      },
      maybeSingle: async () =>
        ({
          data: {
            id: 'user-1',
            username: 'cyber_analyst',
            full_name: 'Cyber Analyst',
            avatar_url: null,
            created_at: '2026-12-10T00:00:00.000Z',
            updated_at: '2026-12-10T00:00:00.000Z',
          } satisfies Profile,
          error: null,
        }),
    }

    const supabase = {
      from: () => chain,
    } as unknown as SupabaseClient
    const repository = createProfileRepository(supabase)

    await expect(
      repository.updateProfile('user-1', {
        username: 'cyber_analyst',
        full_name: 'Cyber Analyst',
      }),
    ).resolves.toMatchObject({ id: 'user-1' })
    expect(updatePayload).toEqual({
      username: 'cyber_analyst',
      full_name: 'Cyber Analyst',
    })
  })

  it('calls password reset and login through Supabase Auth', async () => {
    const signInWithPassword = async (credentials: unknown) => {
      expect(credentials).toEqual({
        email: 'user@example.com',
        password: 'secret123',
      })
      return { data: {}, error: null }
    }
    const resetPasswordForEmail = async (email: string, options: unknown) => {
      expect(email).toBe('user@example.com')
      expect(options).toMatchObject({ redirectTo: expect.any(String) })
      return { data: {}, error: null }
    }
    const supabase = {
      auth: { signInWithPassword, resetPasswordForEmail },
    } as unknown as SupabaseClient
    const auth = createAuthService(supabase)

    await expect(
      auth.signIn(' user@example.com ', 'secret123'),
    ).resolves.toBeUndefined()
    await expect(
      auth.resetPassword(' user@example.com '),
    ).resolves.toBeUndefined()
  })

  it('calls registration, logout, and password update through Supabase Auth', async () => {
    const signUp = async (payload: unknown) => {
      expect(payload).toMatchObject({
        email: 'new@example.com',
        password: 'secret123',
        options: { emailRedirectTo: expect.any(String) },
      })
      return { data: { user: null, session: null }, error: null }
    }
    const signOut = async () => ({ error: null })
    const updateUser = async (payload: unknown) => {
      expect(payload).toEqual({ password: 'new-secret123' })
      return { data: {}, error: null }
    }
    const supabase = {
      auth: { signUp, signOut, updateUser },
    } as unknown as SupabaseClient
    const auth = createAuthService(supabase)

    await expect(auth.signUp('new@example.com', 'secret123')).resolves
      .toMatchObject({ user: null, session: null })
    await expect(auth.signOut()).resolves.toBeUndefined()
    await expect(auth.updatePassword('new-secret123')).resolves.toBeUndefined()
  })

  it('reports invalid profile data through repository errors', async () => {
    const supabase = {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: null,
              error: { message: 'Row not accessible' },
            }),
          }),
        }),
      }),
    } as unknown as SupabaseClient
    const repository = createProfileRepository(supabase)

    await expect(repository.fetchProfile('user-2')).rejects.toThrow(
      'Row not accessible',
    )
  })

  it('returns null for a missing profile and does not insert one', async () => {
    const supabase = {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: null,
              error: null,
            }),
          }),
        }),
      }),
    } as unknown as SupabaseClient
    const repository = createProfileRepository(supabase)

    await expect(repository.fetchProfile('missing-user')).resolves.toBeNull()
  })
})
