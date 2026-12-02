import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import AMapLoader from '@amap/amap-jsapi-loader'
import {
  KeyRound,
  LoaderCircle,
  MapPinned,
  RefreshCw,
  TriangleAlert,
} from 'lucide-react'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  AMAP_CONFIG_EVENT,
  isAmapConfigured,
  loadAmapConfig,
  type AmapConfig,
} from '@/lib/amap-config'
import type { CheckInRecord } from '@/lib/checkin'
import { wgs84ToGcj02 } from '@/lib/coords'
import { errorMessage } from '@/lib/errors'

type AMapLatLng = { lng: number; lat: number }

type AMapMap = {
  on: (event: string, handler: () => void) => void
  setCenter: (center: AMapLatLng) => void
  setZoom: (zoom: number) => void
  destroy: () => void
}

type MapPoint = {
  id: number
  time: string
  label: string
  lat: number
  lng: number
}

type AMapInfoWindow = {
  open: (map: AMapMap, position: AMapLatLng) => void
  setContent: (content: string) => void
  close: () => void
}

type AMapNamespace = {
  Map: new (
    container: HTMLElement,
    options: Record<string, unknown>,
  ) => AMapMap
  // JS API 2.0 用 LngLat(lng, lat)；1.x 的 LatLng(lat, lng) 作为兼容回退。
  LngLat?: new (lng: number, lat: number) => AMapLatLng
  LatLng?: new (lat: number, lng: number) => AMapLatLng
  InfoWindow: new (options: Record<string, unknown>) => AMapInfoWindow
}

type AMapWindow = Window & {
  _AMapSecurityConfig?: { securityJsCode: string }
  AMap?: AMapNamespace
}

/**
 * 统一构造经纬度对象。JS API 2.0 只提供 LngLat（经度在前），1.x 才是
 * LatLng（纬度在前）。直接写死 new AMap.LatLng 在 2.0 下会抛
 * “AMap.LatLng is not a constructor”，这也是之前反复修加载竞态都没解决
 * 的真正原因。这里按实际存在的构造器选择，并正确处理参数顺序。
 */
function createPosition(AMap: AMapNamespace, lat: number, lng: number): AMapLatLng {
  if (typeof AMap.LngLat === 'function') return new AMap.LngLat(lng, lat)
  if (typeof AMap.LatLng === 'function') return new AMap.LatLng(lat, lng)
  throw new Error('高德地图坐标构造器不可用（LngLat / LatLng 均不存在）')
}

/**
 * Loader 内部按 key 缓存单例状态，key 变化时必须先 reset 再 load，
 * 否则会直接 reject「多个不一致的 key」。类型声明未导出 reset，这里补充。
 */
const amapLoader = AMapLoader as typeof AMapLoader & { reset: () => void }

/** 记录上一次 load 使用的 key，用于判断是否需要 reset。 */
let loadedKey: string | null = null

/**
 * Loader 的 callback 只保证脚本执行完，构造函数可能尚未全部挂载。
 * 注意 2.0 提供的是 LngLat 而非 LatLng，两者有一个存在即可。
 */
function isAmapReady(AMap: unknown): AMap is AMapNamespace {
  if (!AMap || typeof AMap !== 'object') return false
  const api = AMap as Record<string, unknown>
  const hasPositionClass =
    typeof api.LngLat === 'function' || typeof api.LatLng === 'function'
  return (
    typeof api.Map === 'function' &&
    hasPositionClass &&
    typeof api.InfoWindow === 'function'
  )
}

function waitForAmap(getApi: () => unknown): Promise<AMapNamespace> {
  return new Promise((resolve, reject) => {
    const start = Date.now()
    const check = () => {
      const api = getApi()
      if (isAmapReady(api)) {
        resolve(api)
        return
      }
      if (Date.now() - start >= 10000) {
        reject(
          new Error(
            '高德地图构造函数就绪超时：请确认网络正常、使用 JS API 2.0，并刷新页面重试。',
          ),
        )
        return
      }
      window.setTimeout(check, 50)
    }
    check()
  })
}

/** 用 DOM 构建信息窗口内容再取 outerHTML，避免把用户输入拼进 HTML 造成注入。 */
function buildInfoContent(point: MapPoint) {
  const card = document.createElement('div')
  card.className = 'checkin-info-card'

  const head = document.createElement('div')
  head.className = 'checkin-info-head'
  const dot = document.createElement('span')
  dot.className = 'checkin-info-dot'
  const title = document.createElement('span')
  title.className = 'checkin-info-title'
  title.textContent = '打卡位置'
  const close = document.createElement('button')
  close.type = 'button'
  close.className = 'checkin-info-close'
  close.dataset.infoClose = 'true'
  close.setAttribute('aria-label', '关闭信息窗')
  close.textContent = '×'
  head.append(dot, title, close)

  const time = document.createElement('p')
  time.className = 'checkin-info-time'
  time.textContent = new Date(point.time).toLocaleString('zh-CN', {
    hour12: false,
  })
  const label = document.createElement('p')
  label.className = 'checkin-info-label'
  label.textContent = point.label
  const coords = document.createElement('p')
  coords.className = 'checkin-info-coords'
  coords.textContent = `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`

  card.append(head, time, label, coords)
  return card.outerHTML
}

/**
 * 用高德官方 Loader 加载 JS API 2.0。Loader 通过 callback 等待脚本执行完成，
 * 但其 resolve 时构造函数仍可能未全部挂载，因此再经 waitForAmap 二次校验。
 * 坐标对象统一由 createPosition 构造，兼容 2.0 的 LngLat 与 1.x 的 LatLng。
 *
 * Loader 是模块级单例并按 key 缓存：key 变化时先 reset 再 load；
 * 仅 jsCode 变化时 reset 强制重新加载（jsCode 只在脚本首次执行时读取）。
 */
function loadAmapSdk(
  key: string,
  securityCode: string,
  lastSecurityCode: string | null,
  forceReload = false,
): Promise<AMapNamespace> {
  const win = window as AMapWindow
  // 安全密钥必须在 load 之前设置。
  win._AMapSecurityConfig = { securityJsCode: securityCode }

  const securityChanged =
    lastSecurityCode !== null && lastSecurityCode !== securityCode
  if (forceReload || securityChanged || loadedKey !== key) {
    amapLoader.reset()
  }
  // 立即记录 key：StrictMode 下两个 effect 会并发调用，若等 load 成功再记录，
  // 第二次调用会再次 reset，删掉第一次正在加载的脚本造成竞态。
  loadedKey = key

  return amapLoader
    .load({ key, version: '2.0' })
    .then(() => {
      // loader 返回的就是 window.AMap；再等构造函数全部就绪才交给建图代码。
      return waitForAmap(() => (window as AMapWindow).AMap)
    })
    .catch((error: unknown) => {
      const detail = error instanceof Error ? error.message : String(error)
      throw new Error(
        `高德地图加载失败：请确认 Key 的服务平台为「Web端(JS API)」、安全密钥与 Key 匹配，且当前域名已加入白名单。${detail ? `（${detail}）` : ''}`,
      )
    })
}

export function CheckInMap({
  records,
  selectedRecord,
}: {
  records: CheckInRecord[]
  selectedRecord?: CheckInRecord | null
}) {
  const [config, setConfig] = useState<AmapConfig>(loadAmapConfig)
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    'idle',
  )
  const [mapError, setMapError] = useState<string | null>(null)
  const [retryToken, setRetryToken] = useState(0)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<AMapMap | null>(null)
  const amapRef = useRef<AMapNamespace | null>(null)
  const infoWindowRef = useRef<AMapInfoWindow | null>(null)
  // 初始化时决定中心点用，避免把 selectedRecord 放进建图 effect 的依赖导致重建。
  // 初始值即首次挂载的选中项；后续变化只在 effect 内同步，不在 render 期间写 ref。
  const selectedIdRef = useRef<number | null>(selectedRecord?.id ?? null)
  // 上一次 loader 加载时使用的 jsCode，用于识别「只改了 jsCode」的情况。
  const lastSecurityCodeRef = useRef<string | null>(null)

  const focusOnPoint = useCallback((point: MapPoint) => {
    const map = mapRef.current
    const AMap = amapRef.current
    const infoWindow = infoWindowRef.current
    if (!map || !AMap || !infoWindow) return
    const position = createPosition(AMap, point.lat, point.lng)
    map.setCenter(position)
    map.setZoom(15)
    infoWindow.setContent(buildInfoContent(point))
    infoWindow.open(map, position)
  }, [])

  const configured = isAmapConfigured(config)
  const points = useMemo(
    () =>
      records
        .filter(
          (record) =>
            Number.isFinite(record.longitude) &&
            Number.isFinite(record.latitude),
        )
        .map((record) => ({
          id: record.id,
          time: record.recorded_at,
          label: record.location,
          ...wgs84ToGcj02(record.longitude, record.latitude),
        })),
    [records],
  )

  useEffect(() => {
    const reload = () => setConfig(loadAmapConfig())
    window.addEventListener(AMAP_CONFIG_EVENT, reload)
    return () => window.removeEventListener(AMAP_CONFIG_EVENT, reload)
  }, [])

  useEffect(() => {
    if (!configured || !containerRef.current) return

    let cancelled = false
    let map: AMapMap | null = null
    let renderTimer = 0
    let closeCleanup: (() => void) | null = null
    setStatus('loading')
    setMapError(null)

    loadAmapSdk(
      config.key,
      config.securityCode,
      lastSecurityCodeRef.current,
      retryToken > 0,
    )
      .then((AMap) => {
        lastSecurityCodeRef.current = config.securityCode
        if (cancelled || !containerRef.current) return

        // 默认定位到最近一次打卡；若父组件已选中某日期则用该点位。
        const initialPoint =
          points.find((point) => point.id === selectedIdRef.current) ??
          points[0]
        const instance = new AMap.Map(containerRef.current, {
          zoom: 15,
          center: initialPoint
            ? createPosition(AMap, initialPoint.lat, initialPoint.lng)
            : createPosition(AMap, 39.9042, 116.4074),
        })
        map = instance
        mapRef.current = instance
        amapRef.current = AMap

        // 底图瓦片鉴权失败时不会抛异常，只留下空白容器。用 complete 事件
        // 判断底图是否真正渲染；超时则说明配置有问题，给可操作的排查提示。
        let rendered = false
        instance.on('complete', () => {
          rendered = true
          if (!cancelled) setStatus('ready')
        })
        renderTimer = window.setTimeout(() => {
          if (cancelled || rendered) return
          setMapError(
            '底图未能显示（地图空白）。请按顺序检查：① Key 的服务平台是否为「Web端(JS API)」；② 安全密钥 jsCode 是否与该 Key 匹配；③ 高德控制台是否已把当前域名加入 Key 的域名白名单（本地为 localhost，线上为部署域名）。',
          )
          setStatus('error')
        }, 10000)

        // isCustom 让信息窗使用我们自己的卡片样式（无默认白框），
        // 箭头由卡片 ::after 绘制，offset 对应图标底部到卡片的间距。
        const infoWindow = new AMap.InfoWindow({
          isCustom: true,
          autoMove: true,
          offset: { x: 0, y: -38 },
        })
        infoWindowRef.current = infoWindow

        // 关闭按钮用事件委托处理：点击卡片内的 × 时关闭信息窗。
        const container = containerRef.current
        const handleCloseClick = (event: MouseEvent) => {
          const target = event.target as HTMLElement | null
          if (target?.closest('[data-info-close]')) infoWindow.close()
        }
        container.addEventListener('click', handleCloseClick)
        closeCleanup = () => container.removeEventListener('click', handleCloseClick)

        // 点位标记已按需求隐藏：不在地图上叠加 Marker，仅保留信息窗。
        // 信息窗不依赖 Marker，由初始定位与热力图日期点击触发。

        // 有初始点位时打开它的信息窗，默认即展示最近一次打卡信息。
        if (initialPoint) focusOnPoint(initialPoint)
      })
      .catch((loadError: unknown) => {
        if (cancelled) return
        setMapError(errorMessage(loadError))
        setStatus('error')
      })

    return () => {
      cancelled = true
      window.clearTimeout(renderTimer)
      closeCleanup?.()
      map?.destroy()
      mapRef.current = null
      amapRef.current = null
      infoWindowRef.current = null
    }
  }, [config.key, config.securityCode, configured, points, retryToken, focusOnPoint])

  // 点击热力图日期切换定位：find 出对应点位，复用同一套中心/信息窗逻辑。
  // 地图刚建好时 focusOnPoint 已在建图 effect 内调用，这里跳过未就绪状态避免重复。
  useEffect(() => {
    selectedIdRef.current = selectedRecord?.id ?? null
    if (status !== 'ready' || !selectedRecord) return
    const point = points.find((item) => item.id === selectedRecord.id)
    if (point) focusOnPoint(point)
  }, [selectedRecord, points, status, focusOnPoint])

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="text-base">打卡地图</CardTitle>
          <CardDescription className="mt-1 text-xs">
            {points.length > 0
              ? `显示 ${points.length} 个打卡位置 · 已按国内 GCJ-02 坐标系转换`
              : '在地图上查看打卡位置'}
          </CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/settings">
            <KeyRound />
            高德 Key 配置
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {configured ? (
          <>
            <div
              ref={containerRef}
              className="h-[360px] w-full overflow-hidden rounded-lg border bg-muted"
            />
            {status === 'loading' ? (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <LoaderCircle className="size-3.5 animate-spin" />
                地图加载中…
              </p>
            ) : null}
            {status === 'error' && mapError ? (
              <div className="space-y-2">
                <p className="flex items-start gap-2 text-xs text-destructive">
                  <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                  {mapError}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setRetryToken((token) => token + 1)}
                >
                  <RefreshCw />
                  重试加载
                </Button>
              </div>
            ) : null}
            {status === 'ready' && points.length === 0 ? (
              <p className="text-xs text-muted-foreground">近 26 周还没有位置记录。</p>
            ) : null}
            <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <MapPinned className="size-3.5" />
              所有点位来自你自己的 Supabase 记录，仅在本地浏览器展示。
            </p>
          </>
        ) : (
          <div className="space-y-3 rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
            <p>请先在设置页配置高德 Key 与安全密钥 jsCode，再查看打卡地图。</p>
            <Button asChild variant="outline" size="sm">
              <Link to="/settings">前往设置</Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
