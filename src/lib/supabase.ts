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
    throw new Error('请填写 Publishable key 或 anon key')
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

/** 探测服务是否可达。/auth/v1/health 同样需要 key，必须一起传。 */
async function probeHealth(url: string, key: string) {
  let response: Response
  try {
    response = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: key, Accept: 'application/json' },
    })
  } catch {
    throw new Error(
      '无法连接到 Supabase，请检查 Project URL、网络连接或浏览器跨域设置',
    )
  }

  if (!response.ok) {
    const detail = await readErrorDetail(response)
    throw new Error(
      `连接失败（HTTP ${response.status}）${detail ? `：${detail}` : ''}。请检查 Project URL 与 key 是否属于同一项目。`,
    )
  }
}

/** 读取 Supabase 错误响应里的具体描述，便于区分 key 无效、项目暂停等情况。 */
async function readErrorDetail(response: Response) {
  try {
    const body = (await response.json()) as {
      message?: string
      error_description?: string
      msg?: string
      hint?: string
    }
    return [body.message ?? body.error_description ?? body.msg, body.hint]
      .filter(Boolean)
      .join('；')
  } catch {
    try {
      return (await response.text()).slice(0, 200)
    } catch {
      return ''
    }
  }
}

function looksLikeKey(key: string) {
  return (
    key.startsWith('sb_publishable_') ||
    key.startsWith('sb_secret_') ||
    key.startsWith('eyJ')
  )
}

/**
 * 验证 key 是否有效。不要用 GET /rest/v1/ 根路径：它只接受 secret key，
 * publishable key 和 anon key 都会在那里得到 401。改用一个真实的表路由，
 * 只要返回的不是 401/403，就说明 key 被接受了。
 */
async function probeApiKey(url: string, key: string) {
  if (!looksLikeKey(key)) {
    throw new Error(
      '填写的内容不像有效的 key：应以 sb_publishable_ 或 eyJ 开头。请从项目 Connect 面板重新复制 Publishable key，注意不要混入空格或引号。',
    )
  }

  let response: Response
  try {
    const endpoint = new URL(`${url}/rest/v1/fuck_timer`)
    endpoint.searchParams.set('select', 'id')
    endpoint.searchParams.set('limit', '0')
    // 同时通过 header 和 URL 参数传递：有些代理会剥离自定义请求头。
    endpoint.searchParams.set('apikey', key)
    response = await fetch(endpoint, {
      headers: {
        apikey: key,
        Accept: 'application/json',
      },
    })
  } catch {
    throw new Error('无法验证 key，请检查网络连接或浏览器跨域设置')
  }

  if (response.status === 401 || response.status === 403) {
    const detail = await readErrorDetail(response)
    const hint = detail.includes('permission denied')
      ? '表存在但 anon 角色没有被授权。请在 SQL Editor 执行：GRANT SELECT, INSERT ON public.fuck_timer TO anon;'
      : key.startsWith('sb_secret_')
        ? '你填的是 secret key，它不能放进浏览器；请改用 Publishable key。'
        : detail.includes('No API key found')
          ? 'Supabase 没有收到 key，请确认 key 输入框里填的是完整的一串字符，前后没有空格或换行。'
          : '请确认 key 来自当前项目（Connect 面板里与这个 URL 同一行）、未被禁用，且项目没有被暂停。'
    throw new Error(
      `连接失败（HTTP ${response.status}）${detail ? `：${detail}` : ''}。${hint}`,
    )
  }

  // 404 表示 key 已通过验证，只是 fuck_timer 表还没建。
  if (response.status === 404) {
    return '连接成功，key 有效；但尚未找到 fuck_timer 表，请先在 SQL Editor 中执行建表语句。'
  }

  if (!response.ok) {
    throw new Error(`连接失败：Supabase 返回 HTTP ${response.status}`)
  }

  return '连接成功，Project URL 与 key 均有效。'
}

export async function testSupabaseConnection(
  input: SupabaseConfigInput,
): Promise<SupabaseTestResult> {
  const url = normalizeSupabaseUrl(input.url)
  const anonKey = input.anonKey.trim()

  if (!anonKey) {
    throw new Error('请填写 Publishable key 或 anon key')
  }

  await probeHealth(url, anonKey)
  const apiKeyMessage = await probeApiKey(url, anonKey)

  const email = input.email.trim()

  if (!email && !input.password) {
    return {
      message: apiKeyMessage,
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
    message: `${apiKeyMessage} 账号也已验证。`,
    accountVerified: true,
  }
}
