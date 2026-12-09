import { useEffect, useRef, useState } from 'react'
import {
  CircleAlert,
  Maximize2,
  Minimize2,
  Radio,
  Wifi,
  WifiOff,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { liveSocketUrl, type LiveControlMessage } from '@/lib/live-client'
import { cn } from '@/lib/utils'

type ScreenWakeLock = { release: () => Promise<void> }
type NavigatorWithWakeLock = Navigator & {
  wakeLock?: { request: (type: 'screen') => Promise<ScreenWakeLock> }
}

export function WatchPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // 只保留最新一帧：网络到达快于绘制时丢弃中间帧，避免延迟累积。
  const pendingFrameRef = useRef<Blob | null>(null)
  const rafRef = useRef<number | null>(null)
  const decodeGenerationRef = useRef(0)
  const hasFrameRef = useRef(false)

  const [connected, setConnected] = useState(false)
  const [hostLive, setHostLive] = useState(false)
  const [hasFrame, setHasFrame] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    document.title = '屏幕直播 · Maker Space'
  }, [])

  useEffect(() => {
    let disposed = false
    let socket: WebSocket | null = null
    let retryTimer: number | undefined

    const paint = (blob: Blob) => {
      const generation = ++decodeGenerationRef.current

      void createImageBitmap(blob)
        .then((bitmap) => {
          // 已有更新帧在解码时丢弃本次结果，保证画面始终是最新的。
          if (disposed || generation !== decodeGenerationRef.current) {
            bitmap.close()
            return
          }

          const canvas = canvasRef.current
          if (!canvas) {
            bitmap.close()
            return
          }
          if (canvas.width !== bitmap.width || canvas.height !== bitmap.height) {
            canvas.width = bitmap.width
            canvas.height = bitmap.height
          }

          const context = canvas.getContext('2d', {
            alpha: false,
            desynchronized: true,
          })
          context?.drawImage(bitmap, 0, 0)
          bitmap.close()

          if (!hasFrameRef.current) {
            hasFrameRef.current = true
            setHasFrame(true)
          }
        })
        .catch(() => undefined)
    }

    const flush = () => {
      rafRef.current = null
      const blob = pendingFrameRef.current
      pendingFrameRef.current = null
      if (blob) paint(blob)
    }

    const onFrame = (data: unknown) => {
      const blob =
        data instanceof Blob
          ? data
          : new Blob([data as ArrayBuffer], { type: 'image/jpeg' })
      pendingFrameRef.current = blob
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(flush)
      }
    }

    const resetFrame = () => {
      pendingFrameRef.current = null
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      decodeGenerationRef.current += 1
      hasFrameRef.current = false
      setHasFrame(false)
    }

    const open = () => {
      if (disposed) return

      const next = new WebSocket(liveSocketUrl('viewer'))
      socket = next
      next.binaryType = 'arraybuffer'

      next.onopen = () => {
        setConnected(true)
        setError(null)
      }

      next.onmessage = (event) => {
        if (typeof event.data === 'string') {
          try {
            const message = JSON.parse(event.data) as LiveControlMessage
            if (message.type === 'live') {
              setHostLive(message.active)
              if (!message.active) {
                setError(null)
                resetFrame()
              }
            }
            if (message.type === 'error') setError(message.message)
          } catch {
            // 忽略无法解析的控制消息。
          }
          return
        }
        onFrame(event.data)
      }

      next.onerror = () => {
        setError('连接直播服务失败，正在重试…')
      }

      next.onclose = () => {
        setConnected(false)
        setHostLive(false)
        resetFrame()
        if (!disposed) retryTimer = window.setTimeout(open, 2000)
      }
    }

    open()

    return () => {
      disposed = true
      if (retryTimer !== undefined) window.clearTimeout(retryTimer)
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
      socket?.close()
    }
  }, [])

  useEffect(() => {
    const wakeLock = (navigator as NavigatorWithWakeLock).wakeLock
    let sentinel: ScreenWakeLock | undefined

    void wakeLock
      ?.request('screen')
      .then((lock) => {
        sentinel = lock
      })
      .catch(() => undefined)

    return () => {
      if (sentinel) void sentinel.release()
    }
  }, [])

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
      }
    } catch {
      setError('当前浏览器不支持全屏，可将手机横屏观看。')
    }
  }

  const waitingText = !connected
    ? '正在连接直播服务…'
    : hostLive
      ? '正在接收画面…'
      : '等待主播开始共享'

  return (
    <div className="min-h-svh bg-background text-foreground">
      <main
        className="relative flex min-h-svh items-center justify-center"
        onClick={toggleFullscreen}
      >
        <canvas
          ref={canvasRef}
          className={cn('block h-auto w-full', hasFrame ? 'opacity-100' : 'hidden')}
        />

        {!hasFrame ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-full border bg-muted/30">
              <Radio className={cn('size-6', connected && 'animate-pulse')} />
            </div>
            <p className="text-base font-medium">{waitingText}</p>
            <p className="max-w-xs text-xs leading-5 text-muted-foreground">
              手机需与电脑在同一局域网。直播开始后，点击画面可切换全屏。
            </p>
          </div>
        ) : null}

        <div className="absolute right-3 bottom-3 z-10 flex items-center gap-1.5">
          <span className="flex items-center gap-1 rounded-full border bg-background/75 px-2 py-1 text-[11px] text-muted-foreground shadow-sm backdrop-blur-sm">
            {connected ? (
              <Wifi className="size-3.5" />
            ) : (
              <WifiOff className="size-3.5" />
            )}
            {connected ? '已连接' : '连接中'}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={(event) => {
              event.stopPropagation()
              void toggleFullscreen()
            }}
            aria-label={isFullscreen ? '退出全屏' : '进入全屏'}
            className="size-8 rounded-full border bg-background/75 shadow-sm backdrop-blur-sm"
          >
            {isFullscreen ? <Minimize2 /> : <Maximize2 />}
          </Button>
        </div>

        {error && !hasFrame ? (
          <div
            role="alert"
            className="absolute inset-x-4 bottom-16 flex items-start gap-2 rounded-lg border bg-background/95 px-3 py-2.5 text-xs leading-5 backdrop-blur-sm"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}
      </main>
    </div>
  )
}
