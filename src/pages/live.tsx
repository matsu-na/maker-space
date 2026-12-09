import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import {
  Check,
  CircleAlert,
  Copy,
  LoaderCircle,
  MonitorUp,
  Play,
  QrCode,
  Radio,
  Smartphone,
  Square,
  Wifi,
} from 'lucide-react'
import QRCode from 'qrcode'

import {
  getWebCodecs,
  H264_CODEC,
  type EncoderConfig,
  type VideoEncoderLike,
} from '@/lib/live-client'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  buildWatchUrl,
  fetchLiveInfo,
  liveSocketUrl,
  type CodecMessage,
  type LiveControlMessage,
  type LiveInfo,
} from '@/lib/live-client'
import { cn } from '@/lib/utils'

type Status = 'idle' | 'starting' | 'live'
type QualityKey = 'high' | 'medium' | 'low'

const QUALITY: Record<
  QualityKey,
  {
    label: string
    maxWidth: number
    fps: number
    jpegQuality: number
    /** WebCodecs 编码目标码率（bps），每帧关键帧需要更高码率。 */
    bitrate: number
  }
> = {
  high: {
    label: '高清',
    maxWidth: 1920,
    fps: 30,
    jpegQuality: 0.85,
    bitrate: 12_000_000,
  },
  medium: {
    label: '均衡（推荐）',
    maxWidth: 1440,
    fps: 30,
    jpegQuality: 0.78,
    bitrate: 7_000_000,
  },
  low: {
    label: '省流',
    maxWidth: 960,
    fps: 30,
    jpegQuality: 0.6,
    bitrate: 3_000_000,
  },
}

// 浏览器支持 WebP 编码时优先使用：同等画质下体积更小，局域网内更流畅。
const FRAME_MIME = (() => {
  const probe = document.createElement('canvas')
  probe.width = probe.height = 1
  return probe.toDataURL('image/webp').startsWith('data:image/webp')
    ? 'image/webp'
    : 'image/jpeg'
})()

function describeCaptureError(error: unknown) {
  if (error instanceof DOMException && error.name === 'NotAllowedError') {
    return '你取消了共享选择，或浏览器拒绝了屏幕共享权限。'
  }
  if (error instanceof Error) return error.message
  return '启动屏幕共享失败，请稍后重试。'
}

export function LivePage() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const socketRef = useRef<WebSocket | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<number | null>(null)
  const encoderRef = useRef<VideoEncoderLike | null>(null)
  const statsRef = useRef({ frames: 0, bytes: 0 })
  const manualStopRef = useRef(false)

  const [info, setInfo] = useState<LiveInfo | null>(null)
  const [infoError, setInfoError] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [viewers, setViewers] = useState(0)
  const [quality, setQuality] = useState<QualityKey>('medium')
  const [ipOverride, setIpOverride] = useState('')
  const [qr, setQr] = useState<{ url: string; dataUrl: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [stats, setStats] = useState<{ fps: number; kbps: number } | null>(null)
  const [encoderLabel, setEncoderLabel] = useState('检测中')

  const activeIp = ipOverride.trim() || info?.ips[0] || ''
  const watchUrl = info ? buildWatchUrl(info, activeIp) : ''
  const qrDataUrl = qr?.url === watchUrl ? qr.dataUrl : null

  useEffect(() => {
    let cancelled = false
    fetchLiveInfo()
      .then((data) => {
        if (cancelled) return
        setInfo(data)
        setInfoError(null)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setInfoError(
          cause instanceof Error ? cause.message : '无法读取直播服务信息',
        )
      })
    return () => {
      cancelled = true
    }
  }, [])

  const stop = useCallback(() => {
    manualStopRef.current = true

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    const encoder = encoderRef.current
    encoderRef.current = null
    if (encoder && encoder.state === 'configured') encoder.close()

    const socket = socketRef.current
    socketRef.current = null
    if (socket && socket.readyState <= WebSocket.OPEN) socket.close()

    const stream = streamRef.current
    streamRef.current = null
    stream?.getTracks().forEach((track) => track.stop())

    const video = videoRef.current
    if (video) video.srcObject = null

    setStatus('idle')
    setViewers(0)
    setStats(null)
    statsRef.current = { frames: 0, bytes: 0 }
  }, [])

  useEffect(() => () => stop(), [stop])

  useEffect(() => {
    const id = window.setInterval(() => {
      const { frames, bytes } = statsRef.current
      statsRef.current = { frames: 0, bytes: 0 }
      setStats(
        frames > 0
          ? { fps: frames, kbps: Math.round((bytes * 8) / 1000) }
          : null,
      )
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (!watchUrl) return

    let cancelled = false
    QRCode.toDataURL(watchUrl, {
      width: 260,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#000000', light: '#ffffff' },
    })
      .then((dataUrl) => {
        if (!cancelled) setQr({ url: watchUrl, dataUrl })
      })
      .catch(() => {
        if (!cancelled) setQr(null)
      })

    return () => {
      cancelled = true
    }
  }, [watchUrl])

  const start = async () => {
    setError(null)
    setStatus('starting')
    manualStopRef.current = false

    if (!info) {
      setError('尚未获取到直播服务信息，请刷新页面重试。')
      setStatus('idle')
      return
    }

    let stream: MediaStream
    let video: HTMLVideoElement
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        throw new Error('当前浏览器不支持屏幕共享，请使用新版 Chrome 或 Edge。')
      }

      stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: 'monitor',
          frameRate: { ideal: QUALITY[quality].fps },
        },
        audio: false,
      })
      streamRef.current = stream

      stream.getVideoTracks()[0]?.addEventListener('ended', () => stop())

      const element = videoRef.current
      if (!element) throw new Error('预览组件尚未就绪，请重试。')
      video = element
      video.srcObject = stream
      await video.play()
    } catch (cause) {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      setError(describeCaptureError(cause))
      setStatus('idle')
      return
    }

    const preset = QUALITY[quality]
    const socket = new WebSocket(liveSocketUrl('host'))
    socket.binaryType = 'arraybuffer'
    socketRef.current = socket

    socket.onopen = () => {
      setStatus('live')

      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d', { alpha: false })
      if (!context) {
        setError('无法创建画面编码器。')
        stop()
        return
      }

      const interval = 1000 / preset.fps
      const webcodecs = getWebCodecs()

      // 尺寸/编码器状态，硬件编码一旦配置就固定尺寸；屏幕共享尺寸变化时自动重建。
      let width = 0
      let height = 0
      let encoder: VideoEncoderLike | null = null
      let useH264 = false
      let frameId = 0

      const closeEncoder = () => {
        if (encoder && encoder.state === 'configured') encoder.close()
        encoder = null
        encoderRef.current = null
      }

      const sendCodecMessage = () => {
        const message: CodecMessage = useH264
          ? {
              type: 'codec',
              format: 'h264',
              codec: H264_CODEC,
              width,
              height,
            }
          : { type: 'codec', format: 'bitmap' }
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify(message))
        }
        setEncoderLabel(useH264 ? 'H.264 硬件编码' : 'WebP/JPEG 软件编码')
      }

      // 探测并配置 WebCodecs H.264 编码器；返回是否成功。
      const configureEncoder = async () => {
        closeEncoder()
        useH264 = false
        if (!webcodecs.VideoEncoder || !webcodecs.VideoFrame || width <= 0) {
          return false
        }
        const config: EncoderConfig = {
          codec: H264_CODEC,
          width,
          height,
          bitrate: preset.bitrate,
          framerate: preset.fps,
          hardwareAcceleration: 'prefer-hardware',
          latencyMode: 'realtime',
          avc: { format: 'annexb' },
        }
        try {
          const support = await webcodecs.VideoEncoder.isConfigSupported(config)
          if (!support.supported || socketRef.current !== socket) return false

          const next = new webcodecs.VideoEncoder({
            output: (chunk) => {
              if (
                socketRef.current !== socket ||
                socket.readyState !== WebSocket.OPEN
              ) {
                return
              }
              const bytes = new Uint8Array(chunk.byteLength)
              chunk.copyTo(bytes)
              socket.send(bytes)
              statsRef.current.frames += 1
              statsRef.current.bytes += bytes.byteLength
            },
            error: () => {
              // 运行时编码失败：降级为图片帧，重新协商观看端。
              if (socketRef.current !== socket) return
              closeEncoder()
              sendCodecMessage()
            },
          })
          next.configure(config)
          encoder = next
          encoderRef.current = next
          useH264 = true
          return true
        } catch {
          closeEncoder()
          return false
        }
      }

      const capture = () => {
        if (socketRef.current !== socket) return
        if (socket.readyState !== WebSocket.OPEN) return

        const sourceWidth = video.videoWidth
        const sourceHeight = video.videoHeight
        if (sourceWidth > 0 && sourceHeight > 0) {
          const scale = Math.min(1, preset.maxWidth / sourceWidth)
          const nextWidth = Math.max(2, Math.round((sourceWidth * scale) / 2) * 2)
          const nextHeight = Math.max(
            2,
            Math.round((sourceHeight * scale) / 2) * 2,
          )

          // 尺寸变化（换显示器/窗口）时重建编码器并重新协商。
          if (nextWidth !== width || nextHeight !== height) {
            width = nextWidth
            height = nextHeight
            canvas.width = width
            canvas.height = height
            void configureEncoder().then(sendCodecMessage)
          }
          context.drawImage(video, 0, 0, width, height)

          if (useH264 && encoder && webcodecs.VideoFrame) {
            const frame = new webcodecs.VideoFrame(canvas, {
              timestamp: Math.round((frameId * 1_000_000) / preset.fps),
            })
            frameId += 1
            try {
              // 每帧都是关键帧，观看端可独立解码、随时加入、随意丢帧。
              encoder.encode(frame, { keyFrame: true })
            } catch {
              closeEncoder()
              sendCodecMessage()
            } finally {
              frame.close()
            }
          } else {
            canvas.toBlob(
              (blob) => {
                if (
                  blob &&
                  socketRef.current === socket &&
                  socket.readyState === WebSocket.OPEN
                ) {
                  socket.send(blob)
                  statsRef.current.frames += 1
                  statsRef.current.bytes += blob.size
                }
              },
              FRAME_MIME,
              preset.jpegQuality,
            )
          }
        }

        timerRef.current = window.setTimeout(capture, interval)
      }

      // 首帧前完成编码协商：观看端先收到 codec 消息，再收到对应格式的帧。
      const sourceWidth = video.videoWidth
      const sourceHeight = video.videoHeight
      if (sourceWidth > 0 && sourceHeight > 0) {
        const scale = Math.min(1, preset.maxWidth / sourceWidth)
        width = Math.max(2, Math.round((sourceWidth * scale) / 2) * 2)
        height = Math.max(2, Math.round((sourceHeight * scale) / 2) * 2)
        canvas.width = width
        canvas.height = height
      }
      void configureEncoder().then(() => {
        if (socketRef.current === socket) sendCodecMessage()
        capture()
      })
    }

    socket.onmessage = (event) => {
      if (typeof event.data !== 'string') return
      try {
        const message = JSON.parse(event.data) as LiveControlMessage
        if (message.type === 'viewers') {
          setViewers(message.count)
        }
        if (message.type === 'error') {
          setError(message.message)
          stop()
        }
      } catch {
        // 忽略无法解析的控制消息。
      }
    }

    socket.onerror = () => {
      setError('无法连接本机直播服务，请确认开发服务器仍在运行。')
      stop()
    }

    socket.onclose = () => {
      if (!manualStopRef.current) {
        setError('直播连接已断开。')
      }
      setStatus('idle')
      setViewers(0)
    }
  }

  const copyWatchUrl = async () => {
    if (!watchUrl) return
    try {
      await navigator.clipboard.writeText(watchUrl)
    } catch {
      const input = document.createElement('textarea')
      input.value = watchUrl
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      input.remove()
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  const isLive = status === 'live'

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="pb-4"
    >
      {infoError ? (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs leading-5"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          <div className="space-y-1">
            <p className="font-medium">未检测到直播服务</p>
            <p className="text-muted-foreground">
              {infoError}。直播中转服务仅支持本地部署，需在本地运行 npm run dev 或 npm run preview 后刷新页面使用；静态部署（如 GitHub Pages）不包含该服务。
            </p>
            <p className="text-muted-foreground">
              详情请阅读
              <Link
                to="/docs/局域网直播"
                className="mx-1 font-medium text-foreground underline underline-offset-2 hover:text-primary"
              >
                局域网直播文档
              </Link>
              。
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="gap-0 overflow-hidden py-0">
          <CardHeader className="border-b bg-muted/20 px-5 py-4">
            <CardTitle className="text-sm">屏幕预览</CardTitle>
            <CardDescription className="text-xs">
              这里看到的内容就是手机收到的画面
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 p-5">
            <div className="relative overflow-hidden rounded-xl border bg-muted/30">
              <video
                ref={videoRef}
                muted
                autoPlay
                playsInline
                className={cn('block h-auto w-full', !isLive && 'min-h-[220px]')}
              />
              {!isLive ? (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 px-4 text-center">
                  {status === 'starting' ? (
                    <>
                      <LoaderCircle className="size-7 animate-spin text-muted-foreground" />
                      <p className="text-sm font-medium">正在启动屏幕共享…</p>
                      <p className="text-xs text-muted-foreground">
                        请在浏览器弹窗中选择「整个屏幕」
                      </p>
                    </>
                  ) : (
                    <>
                      <MonitorUp className="size-7 text-muted-foreground" />
                      <p className="text-sm font-medium">尚未开始共享屏幕</p>
                      <p className="text-xs text-muted-foreground">
                        点击下方按钮，并在弹出的选择器中选择「整个屏幕」
                      </p>
                    </>
                  )}
                </div>
              ) : null}
              {isLive ? (
                <>
                  <span className="absolute top-3 left-3 z-10 flex items-center gap-1.5 rounded-md bg-background/85 px-2 py-1 text-[11px] font-medium backdrop-blur-sm">
                    <Radio className="size-3.5" />
                    正在直播 · {viewers} 人观看
                  </span>
                  {stats ? (
                    <span className="absolute top-3 right-3 z-10 rounded-md bg-background/85 px-2 py-1 font-mono text-[11px] backdrop-blur-sm">
                      {stats.fps} fps · {stats.kbps} kbps · {encoderLabel}
                    </span>
                  ) : null}
                </>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant={isLive ? 'destructive' : 'default'}
                onClick={isLive ? stop : start}
                disabled={status === 'starting' || !info}
              >
                {status === 'starting' ? (
                  <LoaderCircle className="animate-spin" />
                ) : isLive ? (
                  <Square />
                ) : (
                  <Play />
                )}
                {status === 'starting'
                  ? '正在启动'
                  : isLive
                    ? '停止直播'
                    : '开始直播'}
              </Button>

              {status === 'starting' ? (
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <LoaderCircle className="size-3.5 animate-spin" />
                  正在启动
                </span>
              ) : !isLive ? (
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-muted-foreground/40" />
                  未直播
                </span>
              ) : null}

              <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
                画质
                <select
                  value={quality}
                  onChange={(event) =>
                    setQuality(event.target.value as QualityKey)
                  }
                  disabled={isLive || status === 'starting'}
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  {Object.entries(QUALITY).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs leading-5"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" />
                <p>{error}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="gap-0 overflow-hidden py-0">
          <CardHeader className="border-b px-5 py-4">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Smartphone className="size-4" />
              手机观看
            </CardTitle>
            <CardDescription className="text-xs">
              手机与电脑需连接同一个 Wi-Fi
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 p-5">
            <div className="flex aspect-square items-center justify-center rounded-xl border bg-white p-3 shadow-sm">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="扫码观看直播的二维码"
                  className="size-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-center text-neutral-500">
                  <QrCode className="size-8" />
                  <p className="text-xs">等待获取观看地址</p>
                </div>
              )}
            </div>

            {watchUrl ? (
              <div className="space-y-2">
                <p className="break-all rounded-md border bg-muted/30 px-2.5 py-2 font-mono text-[11px] leading-5">
                  {watchUrl}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={copyWatchUrl}
                  className="w-full"
                >
                  {copied ? <Check /> : <Copy />}
                  {copied ? '已复制' : '复制观看链接'}
                </Button>
              </div>
            ) : null}

            <div className="space-y-2 border-t pt-4">
              <label htmlFor="live-ip" className="text-xs font-medium">
                局域网 IP
              </label>
              {info && info.ips.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {info.ips.map((ip) => (
                    <Button
                      key={ip}
                      type="button"
                      size="sm"
                      variant={activeIp === ip ? 'default' : 'outline'}
                      onClick={() => {
                        setIpOverride(ip)
                        setCopied(false)
                      }}
                      className="font-mono text-[11px]"
                    >
                      {ip}
                    </Button>
                  ))}
                </div>
              ) : null}
              <Input
                id="live-ip"
                value={ipOverride}
                onChange={(event) => {
                  setIpOverride(event.target.value)
                  setCopied(false)
                }}
                placeholder="手动填写 IP，二维码会自动更新"
                inputMode="numeric"
                spellCheck={false}
                className="font-mono text-xs"
              />
            </div>

            <ol className="space-y-1.5 border-t pt-4 text-[11px] leading-5 text-muted-foreground">
              <li>1. 点击「开始直播」，在弹窗中选择「整个屏幕」。</li>
              <li>2. 手机扫码打开，点击画面可切换全屏。</li>
            </ol>

            <div className="flex items-start gap-2 rounded-lg border border-dashed bg-muted/20 px-3 py-2.5 text-[11px] leading-5 text-muted-foreground">
              <Wifi className="mt-0.5 size-3.5 shrink-0" />
              仅限同一局域网访问，请只在可信网络内使用。
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  )
}
