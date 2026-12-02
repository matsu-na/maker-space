import { createClient, type SupabaseClient } from '@supabase/supabase-js'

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
    throw new Error('请填写 anon public key')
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

  return next
}

export function clearSupabaseConfig() {
  window.localStorage.removeItem(SUPABASE_CONFIG_STORAGE_KEY)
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

export function createSupabaseClient(
  config: SupabaseConfigInput = loadSupabaseConfig(),
): SupabaseClient {
  const url = normalizeSupabaseUrl(config.url)
  const anonKey = config.anonKey.trim()

  if (!anonKey) {
    throw new Error('请填写 anon public key')
  }

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}

export type SupabaseTestResult = {
  message: string
  accountVerified: boolean
}

export async function testSupabaseConnection(
  input: SupabaseConfigInput,
): Promise<SupabaseTestResult> {
  const url = normalizeSupabaseUrl(input.url)
  const anonKey = input.anonKey.trim()

  if (!anonKey) {
    throw new Error('请填写 anon public key')
  }

  let response: Response
  try {
    response = await fetch(`${url}/rest/v1/`, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        Accept: 'application/json',
      },
    })
  } catch {
    throw new Error(
      '无法连接到 Supabase，请检查 Project URL、网络连接或浏览器跨域设置',
    )
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error('连接失败：anon public key 无效或权限不足')
  }

  if (!response.ok) {
    throw new Error(`连接失败：Supabase 返回 HTTP ${response.status}`)
  }

  const email = input.email.trim()

  if (!email && !input.password) {
    return {
      message: '连接成功，项目地址与 anon public key 有效。',
      accountVerified: false,
    }
  }

  if (!email || !input.password) {
    throw new Error('若要验证账号，请同时填写邮箱和密码')
  }

  const client = createSupabaseClient(input)

  let signInError: Error | null = null
  try {
    const { error } = await client.auth.signInWithPassword({
      email,
      password: input.password,
    })
    signInError = error
  } catch {
    throw new Error('账号验证失败：无法连接 Supabase，请检查网络连接')
  }

  if (signInError) {
    throw new Error(`账号验证失败：${signInError.message}`)
  }

  await client.auth.signOut()

  return {
    message: '连接成功，项目与账号均已验证。',
    accountVerified: true,
  }
}
