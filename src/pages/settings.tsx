import { useEffect, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import {
  ArrowUpRight,
  Check,
  ChevronDown,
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
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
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

function SettingRow({
  icon: Icon,
  title,
  description,
  badge,
  children,
}: {
  icon: LucideIcon
  title: string
  description: string
  badge?: ReactNode
  children: ReactNode
}) {
  return (
    <details className="group border-b border-border/70 last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg px-3 py-4 outline-none transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring group-open:bg-muted/40 [&::-webkit-details-marker]:hidden">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-transparent bg-muted/60 text-muted-foreground transition-colors group-open:border-foreground/10 group-open:bg-background group-open:text-foreground">
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium tracking-tight">{title}</span>
          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
            {description}
          </span>
        </span>
        {badge}
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 group-open:text-foreground" />
      </summary>
      <div className="px-3 pb-6 sm:pl-[60px]">
        <div className="animate-in fade-in-0 slide-in-from-top-1 border-t border-dashed pt-5 duration-200">
          {children}
        </div>
      </div>
    </details>
  )
}

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const [config] = useState(loadSupabaseConfig)
  const [amapConfig, setAmapConfig] = useState(loadAmapConfig)
  const [amapKey, setAmapKey] = useState(amapConfig.key)
  const [amapSecurityCode, setAmapSecurityCode] = useState(
    amapConfig.securityCode,
  )
  const [amapError, setAmapError] = useState<string | null>(null)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)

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

  const confirmResetLocalData = () => {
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
      className="pb-4"
    >
      <div className="mb-9">
        <Badge
          variant="outline"
          className="bg-background/50 text-muted-foreground"
        >
          <Settings2 />
          系统
        </Badge>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          设置
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          管理界面主题、高德地图 Key、本地数据与 Supabase 连接配置。
        </p>
      </div>

      <div className="mt-8 border-y border-border/70">
        <SettingRow
          icon={Sun}
          title="界面主题"
          description="浅色 / 深色，立即生效"
          badge={
            <Badge variant="outline" className="h-5 shrink-0 px-2 text-[10px]">
              {theme === 'dark' ? '深色' : '浅色'}
            </Badge>
          }
        >
          <div
            role="radiogroup"
            aria-label="界面主题"
            className="inline-flex flex-wrap gap-1 rounded-xl border bg-muted/20 p-1"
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
                    'flex items-center gap-2 rounded-lg px-4 py-2 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'bg-background font-medium shadow-sm ring-1 ring-border'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span>{option.label}</span>
                  <span className="hidden text-[11px] text-muted-foreground sm:inline">
                    {option.description}
                  </span>
                  {isActive ? <Check className="size-3.5" /> : null}
                </button>
              )
            })}
          </div>
        </SettingRow>

        <SettingRow
          icon={MapPinned}
          title="高德地图"
          description="JS API Key 与安全密钥，供打卡地图使用"
          badge={
            <Badge
              variant={amapConfigured ? 'default' : 'outline'}
              className="h-5 shrink-0 px-2 text-[10px]"
            >
              {amapConfigured ? '已配置' : '未配置'}
            </Badge>
          }
        >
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
          <div className="mt-3 flex flex-wrap items-center gap-2">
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
            <p className="mt-3 text-xs text-destructive">{amapError}</p>
          ) : null}
          <div className="mt-5 space-y-2 rounded-xl border border-dashed bg-muted/20 p-4 text-[11px] leading-5 text-muted-foreground">
            <p className="flex items-start gap-1.5">
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
              <span>
                凭据仅保存在当前浏览器且以明文传给高德 SDK。若地图显示空白，通常是
                Key 类型选错、jsCode 与 Key 不匹配，或未把当前域名加入白名单——本地访问填
                localhost，线上部署填你的站点域名。公开部署应改用服务端代理转发，避免 Key 被滥用。
              </span>
            </p>
            <p>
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
            <p className="flex items-center gap-1.5">
              <MapPinned className="size-3.5 shrink-0" />
              配置保存后，打卡地图会自动重新加载。
            </p>
          </div>
        </SettingRow>

        <SettingRow
          icon={Database}
          title="Supabase 存储"
          description={config.url || '尚未配置连接地址'}
          badge={
            <Badge
              variant={configured ? 'default' : 'outline'}
              className="h-5 shrink-0 px-2 text-[10px]"
            >
              {configured ? '已配置' : '未配置'}
            </Badge>
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              连接信息与数据表在独立页面管理。
            </p>
            <Button asChild variant="outline" size="sm">
              <Link to="/storage">
                打开存储页
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </SettingRow>

        <SettingRow
          icon={HardDrive}
          title="浏览器本地数据"
          description="Supabase 配置与主题偏好"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              清除后需要重新配置主题、连接配置与高德 Key。
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setResetConfirmOpen(true)}
              className="text-muted-foreground hover:text-foreground"
            >
              <Trash />
              清除
            </Button>
          </div>
        </SettingRow>

        <SettingRow
          icon={Settings2}
          title="关于"
          description="版本与技术栈"
        >
          <dl className="divide-y border-y text-xs">
            {[
              ['版本', '0.0.4'],
              ['技术栈', 'React 19 · Vite 8'],
              ['样式', 'Tailwind CSS 4'],
              ['数据存储', 'Supabase（可选）'],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 py-2">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="mt-3 w-full justify-between sm:w-auto"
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
        </SettingRow>

        <SettingRow
          icon={ShieldCheck}
          title="本地优先"
          description="凭据只保存在当前浏览器"
        >
          <div className="space-y-2 text-xs leading-5 text-muted-foreground">
            <p>
              Supabase 地址与密钥，以及高德 Key 与安全密钥，都只保存在当前浏览器，不会上传到其他服务器。
            </p>
            <p>
              请使用 anon public key；service_role key 会绕过行级安全策略，不应出现在浏览器中。
            </p>
          </div>
        </SettingRow>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="清除本地数据"
        description="确定要清除所有本地数据吗？Supabase 配置与主题偏好都会被删除，页面随后将重新加载。"
        confirmLabel="清除"
        destructive
        onConfirm={confirmResetLocalData}
      />
    </motion.div>
  )
}
