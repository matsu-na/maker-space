export const SUPABASE_CONFIG_STORAGE_KEY = 'maker-space-supabase-config'

export type SupabaseConfig = {
  url: string
  anonKey: string
  email: string
  password: string
  rememberPassword: boolean
  updatedAt: string | null
}

export type SupabaseConfigInput = Omit<SupabaseConfig, 'updatedAt'>

export function emptySupabaseConfig(): SupabaseConfig {
  return {
    url: '',
    anonKey: '',
    email: '',
    password: '',
    rememberPassword: true,
    updatedAt: null,
  }
}

export function loadSupabaseConfig(): SupabaseConfig {
  if (typeof window === 'undefined') {
    return emptySupabaseConfig()
  }

  try {
    const raw = window.localStorage.getItem(SUPABASE_CONFIG_STORAGE_KEY)
    if (!raw) return emptySupabaseConfig()

    const parsed = JSON.parse(raw) as Partial<SupabaseConfig> | null
    if (!parsed || typeof parsed !== 'object') {
      return emptySupabaseConfig()
    }

    return {
      url: typeof parsed.url === 'string' ? parsed.url : '',
      anonKey: typeof parsed.anonKey === 'string' ? parsed.anonKey : '',
      email: typeof parsed.email === 'string' ? parsed.email : '',
      password: typeof parsed.password === 'string' ? parsed.password : '',
      rememberPassword: parsed.rememberPassword !== false,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    }
  } catch {
    return emptySupabaseConfig()
  }
}

export function saveSupabaseConfig(input: SupabaseConfigInput): SupabaseConfig {
  const anonKey = input.anonKey.trim()

  if (!anonKey) {
    throw new Error('请填写 Publishable key 或 anon key')
  }

  const next: SupabaseConfig = {
    ...input,
    url: normalizeSupabaseUrl(input.url),
    anonKey,
    email: input.email.trim(),
    updatedAt: new Date().toISOString(),
  }

  // Password is only persisted when the user explicitly allows it.
  const stored: SupabaseConfig = {
    ...next,
    password: next.rememberPassword ? next.password : '',
  }

  window.localStorage.setItem(
    SUPABASE_CONFIG_STORAGE_KEY,
    JSON.stringify(stored),
  )

  window.dispatchEvent(new Event('maker-space:supabase-config-changed'))

  return next
}

export function clearSupabaseConfig() {
  window.localStorage.removeItem(SUPABASE_CONFIG_STORAGE_KEY)
  window.dispatchEvent(new Event('maker-space:supabase-config-changed'))
}

export function normalizeSupabaseUrl(input: string): string {
  const trimmed = input.trim().replace(/\/+$/, '')
  if (!trimmed) {
    throw new Error('请填写 Supabase Project URL')
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`

  let parsed: URL
  try {
    parsed = new URL(withProtocol)
  } catch {
    throw new Error('Supabase Project URL 格式不正确')
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Supabase Project URL 必须使用 http 或 https')
  }

  return parsed.origin
}
