import { useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import {
  Check,
  CircleCheck,
  CircleX,
  Copy,
  Database,
  Eye,
  EyeOff,
  FileCode2,
  HardDrive,
  LoaderCircle,
  PlugZap,
  Save,
  ShieldCheck,
  Trash,
  Wifi,
} from 'lucide-react'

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
import { cn } from '@/lib/utils'
import { testSupabaseConnection } from '@/lib/supabase'
import {
  clearSupabaseConfig,
  emptySupabaseConfig,
  loadSupabaseConfig,
  saveSupabaseConfig,
  type SupabaseConfig,
  type SupabaseConfigInput,
} from '@/lib/supabase-config'

type Feedback = {
  tone: 'success' | 'error'
  message: string
}

const CREATE_TABLE_SQL = `create table fuck_timer
(
  id          bigint generated always as identity primary key,
  recorded_at timestamp with time zone default now() not null,
  location    text                                   not null,
  latitude    double precision                       not null,
  longitude   double precision                       not null
);

grant select, insert on public.fuck_timer to anon;`

const RLS_SQL = `alter table fuck_timer enable row level security;

create policy "anon read check-ins" on fuck_timer
  for select to anon using (true);

create policy "anon insert check-ins" on fuck_timer
  for insert to anon with check (true);`

function toForm(config: SupabaseConfig): SupabaseConfigInput {
  return {
    url: config.url,
    anonKey: config.anonKey,
    email: config.email,
    password: config.password,
    rememberPassword: config.rememberPassword,
  }
}

function maskSecret(value: string) {
  if (!value) return '—'
  if (value.length <= 12) return '••••••••'
  return `${value.slice(0, 6)}…${value.slice(-4)}`
}

function formatDate(value: string | null) {
  if (!value) return '尚未保存'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '尚未保存'

  return date.toLocaleString('zh-CN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-xs font-medium">
        {label}
      </label>
      {children}
      {hint ? (
        <p className="text-[11px] leading-5 text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

function SqlBlock({ label, sql }: { label: string; sql: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sql)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // 剪贴板不可用时保持原状。
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium">{label}</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void handleCopy()}
          className="h-7 gap-1 px-2 text-xs"
        >
          {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
          {copied ? '已复制' : '复制'}
        </Button>
      </div>
      <pre className="overflow-x-auto rounded-lg border bg-muted/40 p-3 text-[11px] leading-5">
        <code>{sql}</code>
      </pre>
    </div>
  )
}

function StatusRow({
  label,
  value,
  mono = false,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          'max-w-[62%] break-all text-right font-medium',
          mono && 'font-mono text-[11px]',
        )}
      >
        {value}
      </dd>
    </div>
  )
}

export function StoragePage() {
  const [saved, setSaved] = useState<SupabaseConfig>(loadSupabaseConfig)
  const [form, setForm] = useState<SupabaseConfigInput>(() =>
    toForm(loadSupabaseConfig()),
  )
  const [showKey, setShowKey] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState<'save' | 'test' | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const update = <K extends keyof SupabaseConfigInput>(
    key: K,
    value: SupabaseConfigInput[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }))
    setFeedback(null)
  }

  const handleSave = () => {
    setBusy('save')

    try {
      const next = saveSupabaseConfig(form)
      setSaved(next)
      setForm({
        ...toForm(next),
        password: next.rememberPassword ? form.password : '',
      })
      setFeedback({
        tone: 'success',
        message: next.rememberPassword
          ? '配置已保存到本机，账号与密码也已保存在当前浏览器中。'
          : '配置已保存到本机，密码未保存。',
      })
    } catch (error) {
      setFeedback({
        tone: 'error',
        message: error instanceof Error ? error.message : '保存失败，请稍后重试',
      })
    } finally {
      setBusy(null)
    }
  }

  const handleTest = async () => {
    setBusy('test')
    setFeedback(null)

    try {
      const result = await testSupabaseConnection(form)
      setFeedback({ tone: 'success', message: result.message })
    } catch (error) {
      setFeedback({
        tone: 'error',
        message: error instanceof Error ? error.message : '连接失败，请稍后重试',
      })
    } finally {
      setBusy(null)
    }
  }

  const handleClear = () => {
    if (!window.confirm('确定要清除本机保存的 Supabase 配置吗？')) {
      return
    }

    clearSupabaseConfig()
    const empty = emptySupabaseConfig()
    setSaved(empty)
    setForm(toForm(empty))
    setFeedback({ tone: 'success', message: '已清除本机保存的 Supabase 配置。' })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="pb-4"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge
            variant="outline"
            className="mb-3 bg-background/50 text-muted-foreground"
          >
            <Database />
            存储
          </Badge>
          <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
            Supabase 存储
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            配置 Supabase 项目，用它把网站数据保存到云端。连接信息与账号只保存在当前浏览器。
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <HardDrive className="size-3.5" />
          仅保存在本机
        </div>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="gap-0 overflow-hidden py-0">
          <CardHeader className="border-b bg-muted/20 px-5 py-4">
            <CardTitle className="text-sm">连接配置</CardTitle>
            <CardDescription className="text-xs">
              填写 Supabase 项目的公开连接信息，保存后可随时测试。
            </CardDescription>
          </CardHeader>

          <CardContent className="p-5">
            <div className="space-y-5">
              <Field
                id="supabase-url"
                label="Project URL"
                hint="在 Supabase 控制台的 Project Settings → API 中复制。"
              >
                <Input
                  id="supabase-url"
                  value={form.url}
                  onChange={(event) => update('url', event.target.value)}
                  placeholder="https://your-project.supabase.co"
                  inputMode="url"
                  autoComplete="url"
                  spellCheck={false}
                  className="font-mono text-xs"
                />
              </Field>

              <Field
                id="supabase-anon-key"
                label="Publishable key / anon key"
                hint="在 Project Settings → API Keys 或 Connect 面板复制。旧项目的 anon public key 也可用；切勿使用 secret key 或 service_role key。"
              >
                <div className="relative">
                  <Input
                    id="supabase-anon-key"
                    type={showKey ? 'text' : 'password'}
                    value={form.anonKey}
                    onChange={(event) =>
                      update('anonKey', event.target.value)
                    }
                    placeholder="sb_publishable_… 或 eyJ…"
                    autoComplete="off"
                    spellCheck={false}
                    className="pr-10 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((current) => !current)}
                    aria-label={showKey ? '隐藏 anon key' : '显示 anon key'}
                    className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showKey ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </Field>

              <div className="border-t pt-5">
                <p className="text-xs font-medium">数据账号（可选）</p>
                <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
                  填写后可验证账号权限。只填写 URL 和 key 也能保存并测试连接。
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="supabase-email" label="邮箱">
                  <Input
                    id="supabase-email"
                    type="email"
                    value={form.email}
                    onChange={(event) => update('email', event.target.value)}
                    placeholder="you@example.com"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </Field>

                <Field id="supabase-password" label="密码">
                  <div className="relative">
                    <Input
                      id="supabase-password"
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={(event) =>
                        update('password', event.target.value)
                      }
                      placeholder="••••••••"
                      autoComplete="off"
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword((current) => !current)
                      }
                      aria-label={showPassword ? '隐藏密码' : '显示密码'}
                      className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                </Field>
              </div>

              <label className="flex items-start gap-2.5 rounded-lg border bg-muted/20 p-3 text-xs leading-5">
                <input
                  type="checkbox"
                  checked={form.rememberPassword}
                  onChange={(event) =>
                    update('rememberPassword', event.target.checked)
                  }
                  className="mt-0.5 size-4 shrink-0 rounded border-input accent-foreground"
                />
                <span>
                  <span className="block font-medium text-foreground">
                    在本设备保存邮箱与密码
                  </span>
                  <span className="mt-0.5 block text-muted-foreground">
                    关闭后只保存项目地址与 anon key，密码仅用于本次测试。
                  </span>
                </span>
              </label>

              {feedback ? (
                <div
                  role="status"
                  className={cn(
                    'flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs leading-5',
                    feedback.tone === 'success'
                      ? 'border-foreground/15 bg-foreground/5'
                      : 'border-foreground/30 bg-foreground/10',
                  )}
                >
                  {feedback.tone === 'success' ? (
                    <CircleCheck className="mt-0.5 size-4 shrink-0" />
                  ) : (
                    <CircleX className="mt-0.5 size-4 shrink-0" />
                  )}
                  <p>{feedback.message}</p>
                </div>
              ) : null}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t pt-5">
              <Button
                type="button"
                onClick={handleSave}
                disabled={busy !== null}
              >
                {busy === 'save' ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  <Save />
                )}
                保存配置
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleTest}
                disabled={busy !== null}
              >
                {busy === 'test' ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  <Wifi />
                )}
                测试连接
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={handleClear}
                disabled={busy !== null}
                className="ml-auto text-muted-foreground hover:text-foreground"
              >
                <Trash />
                清除
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b px-5 py-4">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Database className="size-4" />
                当前配置
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">状态</span>
                <span className="flex items-center gap-1.5 font-medium">
                  <span
                    className={cn(
                      'size-1.5 rounded-full',
                      saved.url && saved.anonKey
                        ? 'bg-foreground'
                        : 'bg-muted-foreground/40',
                    )}
                  />
                  {saved.url && saved.anonKey ? '已配置' : '未配置'}
                </span>
              </div>

              <dl className="space-y-3 text-xs">
                <StatusRow label="Project URL" value={saved.url || '—'} mono />
                <StatusRow
                  label="Anon Key"
                  value={maskSecret(saved.anonKey)}
                  mono
                />
                <StatusRow label="账号" value={saved.email || '—'} />
                <StatusRow
                  label="密码"
                  value={
                    saved.password && saved.rememberPassword
                      ? '已保存在本机'
                      : '未保存'
                  }
                />
                <StatusRow label="更新时间" value={formatDate(saved.updatedAt)} />
              </dl>

              <div className="flex items-start gap-2 rounded-lg border border-dashed bg-muted/20 px-3 py-2.5 text-[11px] leading-5 text-muted-foreground">
                <HardDrive className="mt-0.5 size-3.5 shrink-0" />
                保存后刷新页面仍会保留，数据存放在浏览器 localStorage 中。
              </div>
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b px-5 py-4">
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldCheck className="size-4" />
                安全提示
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-5 text-xs leading-5 text-muted-foreground">
              <p>
                <strong className="font-medium text-foreground">
                  只保存在本机。
                </strong>{' '}
                配置不会上传到其他服务器。
              </p>
              <p>
                <strong className="font-medium text-foreground">
                  使用 Publishable key（或旧版 anon key）。
                </strong>{' '}
                secret key 与 service_role key 会绕过行级安全策略，绝不能放进浏览器。
              </p>
              <p>
                <strong className="font-medium text-foreground">
                  密码为明文存储。
                </strong>{' '}
                localStorage 不加密，请勿在公共设备上保存密码。
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-4 gap-0 overflow-hidden py-0">
        <CardHeader className="border-b px-5 py-4">
          <CardTitle className="flex items-center gap-2 text-sm">
            <FileCode2 className="size-4" />
            打卡表初始化
          </CardTitle>
          <CardDescription className="text-xs">
            在 Supabase 控制台左侧的 SQL Editor 中依次执行以下 SQL，侧边栏的打卡图就能读写数据。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-5">
          <SqlBlock label="1. 创建 fuck_timer 表" sql={CREATE_TABLE_SQL} />
          <SqlBlock
            label="2. 配置 anon 读取与插入权限（可选）"
            sql={RLS_SQL}
          />
          <p className="text-[11px] leading-5 text-muted-foreground">
            建表语句已包含给 anon 角色授权，否则会报 permission denied。第二段仅在表启用了行级安全（RLS）时需要执行，它允许任何持有公开 key
            的人读写打卡数据，适合个人使用；公开部署请改为按用户鉴权的策略。
          </p>
        </CardContent>
      </Card>

      <Card className="mt-4 gap-0 overflow-hidden py-0">
        <CardHeader className="border-b px-5 py-4">
          <CardTitle className="flex items-center gap-2 text-sm">
            <PlugZap className="size-4" />
            在代码中使用
          </CardTitle>
          <CardDescription className="text-xs">
            页面保存配置后，业务代码可以直接创建 Supabase 客户端。
          </CardDescription>
        </CardHeader>
        <CardContent className="p-5">
          <pre className="overflow-x-auto rounded-lg border bg-muted/40 p-3 text-[11px] leading-5">
            <code>{`import { createSupabaseClient } from '@/lib/supabase'

const supabase = createSupabaseClient()
const { data, error } = await supabase
  .from('your_table')
  .select()`}</code>
          </pre>
          <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
            `createSupabaseClient()` 会读取本机保存的配置；尚未保存时会抛出带提示的错误。
          </p>
        </CardContent>
      </Card>
    </motion.div>
  )
}
