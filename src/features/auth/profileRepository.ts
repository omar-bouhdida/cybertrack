import type { SupabaseClient } from '@supabase/supabase-js'
import type { Profile, ProfileUpdate } from './types'

export class ProfileRepositoryError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ProfileRepositoryError'
  }
}

export function createProfileRepository(supabase: SupabaseClient) {
  async function fetchProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, full_name, avatar_url, created_at, updated_at')
      .eq('id', userId)
      .maybeSingle()

    if (error) throw new ProfileRepositoryError(error.message)
    return data as Profile | null
  }

  async function updateProfile(
    userId: string,
    update: ProfileUpdate,
  ): Promise<Profile> {
    const { data, error } = await supabase
      .from('profiles')
      .update(update)
      .eq('id', userId)
      .select('id, username, full_name, avatar_url, created_at, updated_at')
      .maybeSingle()

    if (error) throw new ProfileRepositoryError(error.message)
    if (!data) {
      throw new ProfileRepositoryError(
        'Your profile was not found. It should be created automatically after registration.',
      )
    }
    return data as Profile
  }

  return { fetchProfile, updateProfile }
}
