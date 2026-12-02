export const AMAP_CONFIG_STORAGE_KEY = 'maker-space-amap-config'
export const AMAP_CONFIG_EVENT = 'maker-space:amap-config-changed'

/**
 * 高德 JS API 2.0 需要用户自行申请 Key 与安全密钥 jsCode。
 * 这里只放显式占位符，代码中不内置任何可用凭据。
 * 申请入口：https://console.amap.com/dev/key/app
 */
export const AMAP_KEY_PLACEHOLDER =
  '请到高德开放平台申请 Web端(JS API) Key 并替换此占位符'
export const AMAP_SECURITY_CODE_PLACEHOLDER =
  '请到高德开放平台申请安全密钥 jsCode 并替换此占位符'

export type AmapConfig = {
  key: string
  securityCode: string
  updatedAt: string | null
}

export type AmapConfigInput = Pick<AmapConfig, 'key' | 'securityCode'>

export function emptyAmapConfig(): AmapConfig {
  return {
    key: '',
    securityCode: '',
    updatedAt: null,
  }
}

export function loadAmapConfig(): AmapConfig {
  if (typeof window === 'undefined') {
    return emptyAmapConfig()
  }

  try {
    const raw = window.localStorage.getItem(AMAP_CONFIG_STORAGE_KEY)
    if (!raw) return emptyAmapConfig()

    const parsed = JSON.parse(raw) as Partial<AmapConfig> | null
    if (!parsed || typeof parsed !== 'object') {
      return emptyAmapConfig()
    }

    return {
      key: typeof parsed.key === 'string' ? parsed.key : '',
      securityCode:
        typeof parsed.securityCode === 'string' ? parsed.securityCode : '',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    }
  } catch {
    return emptyAmapConfig()
  }
}

export function isAmapConfigured(config: AmapConfig = loadAmapConfig()) {
  const key = config.key.trim()
  const securityCode = config.securityCode.trim()
  return (
    Boolean(key) &&
    Boolean(securityCode) &&
    key !== AMAP_KEY_PLACEHOLDER &&
    securityCode !== AMAP_SECURITY_CODE_PLACEHOLDER
  )
}

export function saveAmapConfig(input: AmapConfigInput): AmapConfig {
  const key = input.key.trim()
  const securityCode = input.securityCode.trim()

  if (!key || !securityCode) {
    throw new Error('请同时填写高德 Key 与安全密钥 jsCode')
  }

  if (
    key === AMAP_KEY_PLACEHOLDER ||
    securityCode === AMAP_SECURITY_CODE_PLACEHOLDER
  ) {
    throw new Error('请先到高德开放平台申请 Key 与安全密钥，再替换占位符')
  }

  const next: AmapConfig = {
    key,
    securityCode,
    updatedAt: new Date().toISOString(),
  }

  window.localStorage.setItem(AMAP_CONFIG_STORAGE_KEY, JSON.stringify(next))
  window.dispatchEvent(new Event(AMAP_CONFIG_EVENT))

  return next
}

export function clearAmapConfig() {
  window.localStorage.removeItem(AMAP_CONFIG_STORAGE_KEY)
  window.dispatchEvent(new Event(AMAP_CONFIG_EVENT))
}
