import { useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import {
  CircleCheck,
  CircleX,
  Database,
  Eye,
  EyeOff,
  HardDrive,
  LoaderCircle,
  Save,
  Trash,
  Wifi,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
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

function toForm(config: SupabaseConfig): SupabaseConfigInput {
  return {
    url: config.url,
    anonKey: config.anonKey,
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
  const [busy, setBusy] = useState<'save' | 'test' | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false)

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
      setForm(toForm(next))
      setFeedback({
        tone: 'success',
        message: '配置已保存到本机。',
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

  const confirmClear = () => {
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
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          保存项目的连接信息，测试是否可用。连接信息只保存在当前浏览器。
        </p>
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
                hint="在 Supabase 控制台的 Project Settings → API Keys（或 Connect 面板）复制。"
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
                hint="在 Project Settings → API Keys 或 Connect 面板复制。"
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
                onClick={() => setClearConfirmOpen(true)}
                disabled={busy !== null}
                className="ml-auto text-muted-foreground hover:text-foreground"
              >
                <Trash />
                清除
              </Button>
            </div>
          </CardContent>
        </Card>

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
              <StatusRow label="更新时间" value={formatDate(saved.updatedAt)} />
            </dl>

            <div className="flex items-start gap-2 rounded-lg border border-dashed bg-muted/20 px-3 py-2.5 text-[11px] leading-5 text-muted-foreground">
              <HardDrive className="mt-0.5 size-3.5 shrink-0" />
              保存后刷新页面仍会保留，数据存放在浏览器 localStorage 中。
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="清除 Supabase 配置"
        description="确定要清除本机保存的 Supabase 配置吗？清除后需要重新填写地址和密钥。"
        confirmLabel="清除"
        destructive
        onConfirm={confirmClear}
      />
    </motion.div>
  )
}
