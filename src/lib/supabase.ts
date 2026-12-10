import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null = null

export class SupabaseConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SupabaseConfigurationError'
  }
}

function isLocalUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (
      url.protocol === 'http:' &&
      ['localhost', '127.0.0.1'].includes(url.hostname) &&
      url.username === '' &&
      url.password === ''
    )
  } catch {
    return false
  }
}

function isPublishableKey(value: string): boolean {
  if (value.startsWith('sb_publishable_') || value.startsWith('sb_public_')) {
    return true
  }

  const parts = value.split('.')
  if (parts.length !== 3) return false

  try {
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')),
    ) as { role?: unknown }
    return payload.role !== 'service_role'
  } catch {
    return false
  }
}

export function getSupabaseClient(): SupabaseClient {
  if (client) return client

  const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

  if (!url || !anonKey) {
    throw new SupabaseConfigurationError(
      'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Configure an ignored .env.local using only the local Supabase anon/publishable key.',
    )
  }
  if (!isLocalUrl(url)) {
    throw new SupabaseConfigurationError(
      'VITE_SUPABASE_URL must point to http://localhost or http://127.0.0.1.',
    )
  }
  if (!isPublishableKey(anonKey)) {
    throw new SupabaseConfigurationError(
      'VITE_SUPABASE_ANON_KEY must be a public or publishable key, never a service-role key.',
    )
  }

  client = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })
  return client
}
