/** /api/live-info 返回的本机直播服务信息。 */
export type LiveInfo = {
  ips: string[]
  port: number
  base: string
}

/**
 * 画面帧的编码格式。
 * - h264：WebCodecs 硬件编码的 H.264 Annex-B 帧，每帧为关键帧，可独立解码。
 * - bitmap：canvas.toBlob 编码的 WebP/JPEG 图片帧（回退方案）。
 */
export type FrameFormat = 'h264' | 'bitmap'

/**
 * 编码协商消息：主播开播时下发，服务端缓存后同步给新加入的观看端。
 * 观看端收到二进制帧前必须先收到它，才知道用哪种解码器。
 */
export type CodecMessage =
  | { type: 'codec'; format: 'bitmap' }
  | {
      type: 'codec'
      format: 'h264'
      /** VideoDecoder.configure 所需的 codec 字符串，如 avc1.42001f。 */
      codec: string
      /** avcC 解码配置（base64），部分实现需要它来初始化解码器。 */
      description?: string
      width: number
      height: number
    }

/** 服务端下发的控制消息；画面帧是二进制 WebSocket 消息，单独处理。 */
export type LiveControlMessage =
  | { type: 'live'; active: boolean }
  | { type: 'viewers'; count: number }
  | { type: 'error'; message: string }
  | CodecMessage

// ---- WebCodecs 最小类型声明（lib.dom 尚未覆盖完整定义）----
export type EncodedVideoChunkInit = {
  type: 'key' | 'delta'
  timestamp: number
  duration?: number
  data: BufferSource
}
export type EncodedVideoChunkLike = {
  type: string
  timestamp: number
  duration?: number
  byteLength: number
  copyTo: (destination: Uint8Array) => void
}
export type VideoFrameLike = {
  displayWidth: number
  displayHeight: number
  close: () => void
}
export type EncoderConfig = {
  codec: string
  width: number
  height: number
  bitrate: number
  framerate: number
  hardwareAcceleration?: 'prefer-hardware' | 'prefer-software' | 'no-preference'
  latencyMode?: 'quality' | 'realtime'
  avc?: { format?: 'avc' | 'annexb' }
}
export type VideoEncoderLike = {
  configure: (config: EncoderConfig) => void
  encode: (frame: VideoFrameLike, options?: { keyFrame?: boolean }) => void
  close: () => void
  state: string
}
export type DecoderConfig = {
  codec: string
  codedWidth?: number
  codedHeight?: number
  description?: BufferSource
  hardwareAcceleration?: 'prefer-hardware' | 'prefer-software' | 'no-preference'
  optimizeForLatency?: boolean
}
export type VideoDecoderLike = {
  configure: (config: DecoderConfig) => void
  decode: (chunk: EncodedVideoChunkLike) => void
  reset: () => void
  close: () => void
  state: string
  decodeQueueSize: number
}
type WebCodecsGlobal = {
  VideoEncoder?: {
    isConfigSupported: (config: EncoderConfig) => Promise<{
      supported: boolean
      config?: EncoderConfig
    }>
    new (init: {
      output: (
        chunk: EncodedVideoChunkLike,
        metadata?: { decoderConfig?: DecoderConfig },
      ) => void
      error: (error: DOMException) => void
    }): VideoEncoderLike
  }
  VideoFrame?: new (
    source: CanvasImageSource,
    init: { timestamp: number; duration?: number },
  ) => VideoFrameLike
  EncodedVideoChunk?: new (init: EncodedVideoChunkInit) => EncodedVideoChunkLike
  VideoDecoder?: new (init: {
    output: (frame: VideoFrameLike) => void
    error: (error: DOMException) => void
  }) => VideoDecoderLike
}

export function getWebCodecs(): WebCodecsGlobal {
  return globalThis as unknown as WebCodecsGlobal
}

/** H.264 Baseline 3.1：手机硬解兼容性最好，配合每帧关键帧可独立解码。 */
export const H264_CODEC = 'avc1.42E01F'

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
