import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowUpRight,
  Check,
  Database,
  ExternalLink,
  HardDrive,
  MapPinned,
  Moon,
  Save,
  Settings2,
  ShieldCheck,
  Sun,
  Trash,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import { Link } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useTheme, type Theme } from '@/hooks/use-theme'
import {
  AMAP_CONFIG_EVENT,
  clearAmapConfig,
  isAmapConfigured,
  loadAmapConfig,
  saveAmapConfig,
} from '@/lib/amap-config'
import { errorMessage } from '@/lib/errors'
import { loadSupabaseConfig } from '@/lib/supabase-config'
import { cn } from '@/lib/utils'

const themeOptions: {
  value: Theme
  label: string
  description: string
  icon: typeof Sun
}[] = [
  {
    value: 'light',
    label: '浅色',
    description: '近白背景，近黑强调',
    icon: Sun,
  },
  {
    value: 'dark',
    label: '深色',
    description: '近黑背景，近白强调',
    icon: Moon,
  },
]

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const [config] = useState(loadSupabaseConfig)
  const [amapConfig, setAmapConfig] = useState(loadAmapConfig)
  const [amapKey, setAmapKey] = useState(amapConfig.key)
  const [amapSecurityCode, setAmapSecurityCode] = useState(
    amapConfig.securityCode,
  )
  const [amapError, setAmapError] = useState<string | null>(null)

  const configured = Boolean(config.url && config.anonKey)
  const amapConfigured = isAmapConfigured(amapConfig)

  useEffect(() => {
    const reload = () => {
      const next = loadAmapConfig()
      setAmapConfig(next)
      setAmapKey(next.key)
      setAmapSecurityCode(next.securityCode)
    }
    window.addEventListener(AMAP_CONFIG_EVENT, reload)
    return () => window.removeEventListener(AMAP_CONFIG_EVENT, reload)
  }, [])

  const handleSaveAmap = () => {
    setAmapError(null)
    try {
      setAmapConfig(
        saveAmapConfig({ key: amapKey, securityCode: amapSecurityCode }),
      )
    } catch (error) {
      setAmapError(errorMessage(error))
    }
  }

  const handleClearAmap = () => {
    setAmapKey('')
    setAmapSecurityCode('')
    setAmapError(null)
    clearAmapConfig()
    setAmapConfig(loadAmapConfig())
  }

  const handleResetLocalData = () => {
    const confirmed = window.confirm(
      '确定要清除所有本地数据吗？Supabase 配置与主题偏好都会被删除。',
    )

    if (!confirmed) return

    Object.keys(window.localStorage)
      .filter((key) => key.startsWith('maker-space-'))
      .forEach((key) => window.localStorage.removeItem(key))

    window.location.reload()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="max-w-4xl pb-4"
    >
      <div>
        <Badge
          variant="outline"
          className="mb-3 bg-background/50 text-muted-foreground"
        >
          <Settings2 />
          系统
        </Badge>
        <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          设置
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          管理界面主题、高德地图 Key、本地数据与 Supabase 存储配置。
        </p>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b bg-muted/20 px-5 py-4">
              <CardTitle className="text-sm">外观</CardTitle>
              <CardDescription className="text-xs">
                主题会立即生效，并保存在当前浏览器中。
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5">
              <div
                role="radiogroup"
                aria-label="界面主题"
                className="grid gap-3 sm:grid-cols-2"
              >
                {themeOptions.map((option) => {
                  const Icon = option.icon
                  const isActive = theme === option.value

                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => setTheme(option.value)}
                      className={cn(
                        'group relative flex items-start gap-3 rounded-xl border p-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                        isActive
                          ? 'border-foreground/30 bg-foreground/5'
                          : 'border-border hover:bg-muted/40',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-10 shrink-0 items-center justify-center rounded-lg border',
                          option.value === 'light'
                            ? 'border-black/10 bg-white text-neutral-950'
                            : 'border-white/15 bg-neutral-950 text-white',
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">
                          {option.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-5 text-muted-foreground">
                          {option.description}
                        </span>
                      </span>
                      {isActive ? (
                        <Check className="mt-0.5 size-4 shrink-0" />
                      ) : null}
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b bg-muted/20 px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-sm">地图服务</CardTitle>
                  <CardDescription className="text-xs">
                    配置高德 JS API Key 与安全密钥，供打卡地图使用。
                  </CardDescription>
                </div>
                <Badge
                  variant={amapConfigured ? 'default' : 'outline'}
                  className="h-5 px-2 text-[10px]"
                >
                  {amapConfigured ? '已配置' : '未配置'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-xs font-medium">Web端(JS API) Key</span>
                  <Input
                    value={amapKey}
                    onChange={(event) => setAmapKey(event.target.value)}
                    placeholder="请填写自行申请的高德 Key"
                    autoComplete="off"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-medium">安全密钥 jsCode</span>
                  <Input
                    value={amapSecurityCode}
                    onChange={(event) => setAmapSecurityCode(event.target.value)}
                    placeholder="请填写对应的安全密钥"
                    autoComplete="off"
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" onClick={handleSaveAmap}>
                  <Save />
                  保存配置
                </Button>
                {amapConfig.key || amapConfig.securityCode ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={handleClearAmap}
                  >
                    <Trash2 />
                    清除
                  </Button>
                ) : null}
              </div>
              {amapError ? (
                <p className="text-xs text-destructive">{amapError}</p>
              ) : null}
              <p className="flex items-start gap-1.5 text-[11px] leading-5 text-muted-foreground">
                <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  凭据仅保存在当前浏览器且以明文传给高德 SDK。若地图显示空白，通常是
                  Key 类型选错、jsCode 与 Key 不匹配，或未把当前域名加入白名单——本地访问填
                  localhost，线上部署填你的站点域名。公开部署应改用服务端代理转发，避免 Key 被滥用。
                </span>
              </p>
              <p className="text-[11px] text-muted-foreground">
                申请入口：
                <a
                  href="https://console.amap.com/dev/key/app"
                  target="_blank"
                  rel="noreferrer"
                  className="ml-1 inline-flex items-center gap-0.5 underline underline-offset-2"
                >
                  高德开放平台控制台 <ExternalLink className="size-3" />
                </a>
                ，创建应用后添加 Key，服务平台选择「Web端(JS API)」，同时获取安全密钥。
              </p>
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <MapPinned className="size-3.5 shrink-0" />
                配置保存后，打卡地图会自动重新加载。
              </p>
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b bg-muted/20 px-5 py-4">
              <CardTitle className="text-sm">数据与存储</CardTitle>
              <CardDescription className="text-xs">
                管理 Supabase 连接信息与保存在浏览器中的本地数据。
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y p-0">
              <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-foreground/5">
                    <Database className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">Supabase 存储</p>
                    <p className="mt-1 truncate text-[11px] text-muted-foreground">
                      {config.url || '尚未配置连接地址'}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge
                    variant={configured ? 'default' : 'outline'}
                    className="h-5 px-2 text-[10px]"
                  >
                    {configured ? '已配置' : '未配置'}
                  </Badge>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/storage">管理</Link>
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-foreground/5">
                    <HardDrive className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">浏览器本地数据</p>
                    <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
                      包含 Supabase 配置、账号凭据与主题偏好。
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetLocalData}
                  className="shrink-0 text-muted-foreground hover:text-foreground"
                >
                  <Trash />
                  清除
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b px-5 py-4">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Settings2 className="size-4" />
                关于
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">版本</span>
                <span className="font-mono">0.0.0</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">技术栈</span>
                <span className="text-right">React 19 · Vite 8</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">样式</span>
                <span className="text-right">Tailwind CSS 4</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">数据存储</span>
                <span className="text-right">Supabase（可选）</span>
              </div>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="mt-1 w-full justify-between"
              >
                <a
                  href="https://github.com/matsu-na/maker-space"
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub 仓库
                  <ArrowUpRight />
                </a>
              </Button>
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b px-5 py-4">
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldCheck className="size-4" />
                本地优先
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-5 text-xs leading-5 text-muted-foreground">
              <p>
                Supabase 地址、密钥与账号，以及高德 Key 与安全密钥，都只保存在当前浏览器，不会上传到其他服务器。
              </p>
              <p>
                请使用 anon public key；service_role key 会绕过行级安全策略，不应出现在浏览器中。
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  )
}
