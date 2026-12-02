import { useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowUpRight,
  Check,
  Database,
  HardDrive,
  Moon,
  Settings2,
  ShieldCheck,
  Sun,
  Trash,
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
import { useTheme, type Theme } from '@/hooks/use-theme'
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

  const configured = Boolean(config.url && config.anonKey)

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
          管理界面主题、本地数据与 Supabase 存储配置。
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
                Supabase 地址、密钥与账号只保存在当前浏览器，不会上传到其他服务器。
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
