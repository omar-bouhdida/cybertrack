import type { Session, User } from '@supabase/supabase-js'

export interface Profile {
  id: string
  username: string | null
  full_name: string | null
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface ProfileUpdate {
  username?: string | null
  full_name?: string | null
  avatar_url?: string | null
}

export interface AuthState {
  session: Session | null
  user: User | null
  profile: Profile | null
  isLoading: boolean
  error: string | null
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<unknown>
  resetPassword: (email: string) => Promise<void>
  updatePassword: (password: string) => Promise<void>
  refreshProfile: () => Promise<void>
  updateProfile: (update: ProfileUpdate) => Promise<void>
  signOut: () => Promise<void>
}
