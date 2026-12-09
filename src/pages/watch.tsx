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
import {
  getWebCodecs,
  liveSocketUrl,
  type CodecMessage,
  type LiveControlMessage,
  type VideoDecoderLike,
  type VideoFrameLike,
} from '@/lib/live-client'
import { cn } from '@/lib/utils'

type ScreenWakeLock = { release: () => Promise<void> }
type NavigatorWithWakeLock = Navigator & {
  wakeLock?: { request: (type: 'screen') => Promise<ScreenWakeLock> }
}

export function WatchPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // 只保留最新一帧：网络到达快于绘制时丢弃中间帧，避免延迟累积。
  const pendingFrameRef = useRef<ArrayBuffer | null>(null)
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
    let decoder: VideoDecoderLike | null = null
    let format: CodecMessage['format'] | null = null
    let frameId = 0
    const webcodecs = getWebCodecs()

    const context = () =>
      canvasRef.current?.getContext('2d', {
        alpha: false,
        desynchronized: true,
      }) ?? null

    const markHasFrame = () => {
      if (!hasFrameRef.current) {
        hasFrameRef.current = true
        setHasFrame(true)
      }
    }

    // H.264 帧：VideoDecoder 解码后直接绘制 VideoFrame。
    const drawVideoFrame = (frame: VideoFrameLike) => {
      if (disposed) {
        frame.close()
        return
      }
      const canvas = canvasRef.current
      if (!canvas) {
        frame.close()
        return
      }
      if (
        canvas.width !== frame.displayWidth ||
        canvas.height !== frame.displayHeight
      ) {
        canvas.width = frame.displayWidth
        canvas.height = frame.displayHeight
      }
      context()?.drawImage(frame as unknown as CanvasImageSource, 0, 0)
      frame.close()
      markHasFrame()
    }

    // 图片帧（回退）：createImageBitmap 解码，只画最新帧。
    const paintBitmap = (data: ArrayBuffer) => {
      const generation = ++decodeGenerationRef.current
      const blob = new Blob([data], { type: 'image/webp' })

      void createImageBitmap(blob)
        .then((bitmap) => {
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
          context()?.drawImage(bitmap, 0, 0)
          bitmap.close()
          markHasFrame()
        })
        .catch(() => undefined)
    }

    const closeDecoder = () => {
      if (decoder && decoder.state === 'configured') decoder.close()
      decoder = null
      format = null
    }

    // 收到主播的编码协商消息后配置对应解码器。
    const applyCodec = (message: CodecMessage) => {
      if (message.format === 'bitmap') {
        closeDecoder()
        format = 'bitmap'
        setError(null)
        return
      }

      if (!webcodecs.VideoDecoder || !webcodecs.EncodedVideoChunk) {
        closeDecoder()
        setError('当前浏览器不支持 H.264 硬解，无法观看直播。')
        return
      }

      closeDecoder()
      try {
        const next = new webcodecs.VideoDecoder({
          output: drawVideoFrame,
          error: () => {
            if (!disposed) setError('H.264 解码失败，请刷新页面重试。')
          },
        })
        next.configure({
          codec: message.codec,
          codedWidth: message.width,
          codedHeight: message.height,
          hardwareAcceleration: 'prefer-hardware',
          optimizeForLatency: true,
        })
        decoder = next
        format = 'h264'
        setError(null)
      } catch {
        closeDecoder()
        setError('初始化 H.264 解码器失败，请刷新页面重试。')
      }
    }

    // rAF 里只处理最新一帧：H.264 每帧关键帧，积压时直接丢弃不影响后续画面。
    const flush = () => {
      rafRef.current = null
      const data = pendingFrameRef.current
      pendingFrameRef.current = null
      if (!data) return

      if (format === 'h264') {
        if (
          !decoder ||
          decoder.state !== 'configured' ||
          !webcodecs.EncodedVideoChunk ||
          decoder.decodeQueueSize > 2
        ) {
          return
        }
        try {
          const chunk = new webcodecs.EncodedVideoChunk({
            type: 'key',
            timestamp: Math.round((frameId * 1_000_000) / 30),
            data: new Uint8Array(data),
          })
          frameId += 1
          decoder.decode(chunk)
        } catch {
          // 忽略损坏或格式不匹配的帧。
        }
        return
      }

      if (format === 'bitmap') paintBitmap(data)
    }

    const onFrame = (data: unknown) => {
      if (!(data instanceof ArrayBuffer)) return
      pendingFrameRef.current = data
      if (!format) return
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
      closeDecoder()
      frameId = 0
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
            if (message.type === 'codec') applyCodec(message)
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
      closeDecoder()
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
