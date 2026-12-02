import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import {
  loadSupabaseConfig,
  normalizeSupabaseUrl,
  type SupabaseConfigInput,
} from '@/lib/supabase-config'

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
      message: '连接成功，Project URL 与 anon public key 有效。',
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
    message: '连接成功，存储与账号均已验证。',
    accountVerified: true,
  }
}
