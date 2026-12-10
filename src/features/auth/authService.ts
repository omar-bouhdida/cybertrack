import type { SupabaseClient } from '@supabase/supabase-js'

export class AuthServiceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthServiceError'
  }
}

function userMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message
  }
  return 'Authentication request failed. Please try again.'
}

export function createAuthService(supabase: SupabaseClient) {
  return {
    async signIn(email: string, password: string) {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) throw new AuthServiceError(userMessage(error))
    },

    async signUp(email: string, password: string) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
        },
      })
      if (error) throw new AuthServiceError(userMessage(error))
      return data
    },

    async signOut() {
      const { error } = await supabase.auth.signOut()
      if (error) throw new AuthServiceError(userMessage(error))
    },

    async resetPassword(email: string) {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: `${window.location.origin}/reset-password` },
      )
      if (error) throw new AuthServiceError(userMessage(error))
    },

    async updatePassword(password: string) {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw new AuthServiceError(userMessage(error))
    },
  }
}
