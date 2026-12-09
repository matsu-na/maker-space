/** /api/live-info 返回的本机直播服务信息。 */
export type LiveInfo = {
  ips: string[]
  port: number
  base: string
}

/** 服务端下发的控制消息；画面帧是二进制 WebSocket 消息，单独处理。 */
export type LiveControlMessage =
  | { type: 'live'; active: boolean }
  | { type: 'viewers'; count: number }
  | { type: 'error'; message: string }

export async function fetchLiveInfo(): Promise<LiveInfo> {
  const response = await fetch(`${import.meta.env.BASE_URL}api/live-info`, {
    cache: 'no-store',
  })
  if (!response.ok) {
    throw new Error(`无法读取直播服务信息（HTTP ${response.status}）`)
  }
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('当前环境没有直播服务，请在本地运行 npm run dev')
  }
  return (await response.json()) as LiveInfo
}

export function liveSocketUrl(role: 'host' | 'viewer') {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/__live?role=${role}`
}

export function buildWatchUrl(info: LiveInfo, ip: string) {
  const address = ip.trim()
  if (!address) return ''
  return `${window.location.protocol}//${address}:${info.port}${info.base}watch`
}
