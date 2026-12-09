import type { Server as HttpServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import type {
  Connect,
  HttpServer as ViteHttpServer,
  PreviewServer,
  ViteDevServer,
} from 'vite'
import { WebSocket, WebSocketServer, type RawData } from 'ws'

const LIVE_PATH = '/__live'
const INFO_PATH = '/api/live-info'
// 观看端积压超过约 0.5 秒就丢帧，避免延迟越滚越大。
const MAX_BUFFERED_BYTES = 512 * 1024

type LiveRole = 'host' | 'viewer'
type LiveSocket = WebSocket & { liveRole?: LiveRole }

/** 收集可用于局域网访问的 IPv4 地址，优先常见的私网段。 */
function lanIPv4Addresses(): string[] {
  const addresses = new Set<string>()

  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family !== 'IPv4' || entry.internal) continue
      if (entry.address.startsWith('169.254.')) continue
      addresses.add(entry.address)
    }
  }

  const priority = (address: string) => {
    if (address.startsWith('192.168.')) return 0
    if (address.startsWith('10.')) return 1
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(address)) return 2
    return 3
  }

  return [...addresses].sort(
    (a, b) => priority(a) - priority(b) || a.localeCompare(b),
  )
}

function resolvePort(server: HttpServer, hostHeader: string | undefined) {
  const address = server.address()
  if (address && typeof address !== 'string') return address.port

  const fromHost = Number(hostHeader?.split(':').pop())
  return Number.isInteger(fromHost) && fromHost > 0 ? fromHost : 5173
}

/**
 * 局域网直播中转：主播通过 WebSocket 推送画面帧，服务端原样转发给所有观看端。
 * 帧的编码格式由主播开播时下发的 codec 控制消息约定，服务端只负责缓存与转发。
 * 只在本地 dev / preview 服务中生效，静态部署时不存在该服务。
 */
export function lanLivePlugin() {
  let hostSocket: LiveSocket | null = null
  // 主播当前的编码协商消息，新加入的观看端需要先收到它才能正确解码。
  let codecMessage: string | null = null
  const viewers = new Set<LiveSocket>()

  const sendControl = (sockets: Iterable<LiveSocket>, message: unknown) => {
    const payload = JSON.stringify(message)
    for (const socket of sockets) {
      if (socket.readyState === WebSocket.OPEN) socket.send(payload)
    }
  }

  const notifyViewers = () => {
    sendControl(viewers, { type: 'live', active: hostSocket !== null })
  }

  const notifyHost = () => {
    if (hostSocket) {
      sendControl([hostSocket], { type: 'viewers', count: viewers.size })
    }
  }

  const attach = (
    viteServer: ViteHttpServer | null,
    middlewares: Connect.Server,
    base: string,
  ) => {
    if (!viteServer) return
    // dev / preview 默认都是 http.Server，也支持 https.Server 的 upgrade 事件。
    const httpServer = viteServer as HttpServer

    middlewares.use((req, res, next) => {
      const pathname = (req.url ?? '').split('?')[0]
      if (!pathname.endsWith(INFO_PATH)) {
        next()
        return
      }

      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.setHeader('Cache-Control', 'no-store')
      res.end(
        JSON.stringify({
          ips: lanIPv4Addresses(),
          port: resolvePort(httpServer, req.headers.host),
          base,
        }),
      )
    })

    const wss = new WebSocketServer({ noServer: true })

    httpServer.on('upgrade', (request, socket, head) => {
      let parsed: URL
      try {
        parsed = new URL(request.url ?? '', 'http://localhost')
      } catch {
        return
      }
      if (parsed.pathname !== LIVE_PATH) return

      const role = parsed.searchParams.get('role')
      if (role !== 'host' && role !== 'viewer') {
        socket.destroy()
        return
      }

      wss.handleUpgrade(request, socket, head, (ws) => {
        const liveSocket = ws as LiveSocket
        liveSocket.liveRole = role
        wss.emit('connection', liveSocket, request)
      })
    })

    wss.on('connection', (socket: LiveSocket) => {
      // 单个连接异常不应影响 Vite 开发服务器本身。
      socket.on('error', () => undefined)

      if (socket.liveRole === 'host') {
        if (hostSocket && hostSocket.readyState === WebSocket.OPEN) {
          socket.send(
            JSON.stringify({ type: 'error', message: '已有主播正在直播' }),
          )
          socket.close(1008, 'host-exists')
          return
        }

        hostSocket = socket
        notifyViewers()
        notifyHost()

        socket.on('message', (data: RawData, isBinary: boolean) => {
          if (hostSocket !== socket) return

          if (!isBinary) {
            // 主播下发的控制消息（如 codec 协商）：缓存并广播，不当作画面帧。
            const text = data.toString()
            try {
              const message = JSON.parse(text) as { type?: string }
              if (message.type === 'codec') {
                codecMessage = text
                sendControl(viewers, message)
              }
            } catch {
              // 忽略格式不对的控制消息。
            }
            return
          }

          for (const viewer of viewers) {
            if (viewer.readyState !== WebSocket.OPEN) continue
            if (viewer.bufferedAmount > MAX_BUFFERED_BYTES) continue
            viewer.send(data)
          }
        })

        socket.on('close', () => {
          if (hostSocket === socket) {
            hostSocket = null
            codecMessage = null
          }
          notifyViewers()
          notifyHost()
        })
        return
      }

      viewers.add(socket)
      socket.send(
        JSON.stringify({ type: 'live', active: hostSocket !== null }),
      )
      // 先同步编码格式，观看端才能正确解读随后的二进制帧。
      if (codecMessage) socket.send(codecMessage)
      notifyHost()

      socket.on('close', () => {
        viewers.delete(socket)
        notifyHost()
      })
    })
  }

  return {
    name: 'maker-space-lan-live',
    configureServer(server: ViteDevServer) {
      attach(server.httpServer, server.middlewares, server.config.base)
    },
    configurePreviewServer(server: PreviewServer) {
      attach(server.httpServer, server.middlewares, server.config.base)
    },
  }
}
