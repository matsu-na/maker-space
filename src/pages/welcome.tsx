import { useState } from 'react'
import type { Variants } from 'motion/react'
import { motion } from 'motion/react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Database,
  HardDrive,
  KeyRound,
  Settings2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { loadSupabaseConfig, type SupabaseConfig } from '@/lib/supabase-config'
import { cn } from '@/lib/utils'

const stagger: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
}

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: 'easeOut' },
  },
}

const quickLinks: {
  title: string
  description: string
  to: string
  icon: LucideIcon
}[] = [
  {
    title: 'Supabase 存储',
    description: '把网站数据保存到云端，连接信息留在本机。',
    to: '/storage',
    icon: Database,
  },
  {
    title: '账号与密钥',
    description: '管理邮箱、密码与 anon key 的本地保存选项。',
    to: '/storage',
    icon: KeyRound,
  },
  {
    title: '界面设置',
    description: '切换黑白主题，清理本地数据与偏好。',
    to: '/settings',
    icon: Settings2,
  },
]

function formatDate(value: string | null) {
  if (!value) return '—'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleDateString('zh-CN')
}

function LocalOverview({
  config,
  configured,
}: {
  config: SupabaseConfig
  configured: boolean
}) {
  const credentialsSaved = Boolean(
    config.email && config.password && config.rememberPassword,
  )

  return (
    <div className="relative mx-auto w-full max-w-[520px]">
      <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-foreground/10 via-foreground/5 to-transparent opacity-70 blur-3xl" />

      <div className="relative overflow-hidden rounded-[2rem] border bg-card/90 shadow-2xl shadow-black/5 backdrop-blur-xl dark:shadow-black/40">
        <div className="flex h-11 items-center gap-2 border-b bg-muted/30 px-4">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-foreground/30" />
            <span className="size-2.5 rounded-full bg-foreground/20" />
            <span className="size-2.5 rounded-full bg-foreground/10" />
          </div>
          <span className="mx-auto flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
            <HardDrive className="size-3" />
            本地概览
          </span>
          <Badge
            variant="outline"
            className="border-foreground/15 bg-foreground/5 text-[9px] text-foreground"
          >
            Local
          </Badge>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                数据与偏好
              </p>
              <h3 className="mt-1 text-base font-semibold tracking-tight">
                当前状态
              </h3>
            </div>
            <span className="flex size-9 items-center justify-center rounded-xl bg-foreground/5">
              <ShieldCheck className="size-4" />
            </span>
          </div>

          <div className="mt-4 rounded-2xl border bg-background/60 px-4">
            <div className="divide-y text-xs">
              <div className="flex items-center gap-3 py-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground/5">
                  <Database className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">Supabase 存储</p>
                  <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                    {config.url || '尚未配置连接地址'}
                  </p>
                </div>
                <span
                  className={cn(
                    'size-1.5 shrink-0 rounded-full',
                    configured ? 'bg-foreground' : 'bg-muted-foreground/40',
                  )}
                />
              </div>

              <div className="flex items-center gap-3 py-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground/5">
                  <KeyRound className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">账号凭据</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    仅用于 Supabase 登录
                  </p>
                </div>
                <span className="shrink-0 text-[10px] text-muted-foreground">
                  {credentialsSaved ? '已保存在本机' : '未保存'}
                </span>
              </div>

              <div className="flex items-center gap-3 py-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground/5">
                  <HardDrive className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">保存位置</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    浏览器 localStorage
                  </p>
                </div>
                <Check className="size-3.5 shrink-0 text-muted-foreground" />
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border bg-background/60 p-3">
              <p className="text-[10px] text-muted-foreground">主题</p>
              <p className="mt-1 text-sm font-semibold tracking-tight">黑白</p>
            </div>
            <div className="rounded-xl border bg-background/60 p-3">
              <p className="text-[10px] text-muted-foreground">最近保存</p>
              <p className="mt-1 text-sm font-semibold tracking-tight">
                {formatDate(config.updatedAt)}
              </p>
            </div>
          </div>

          <Button
            asChild
            variant="secondary"
            size="sm"
            className="mt-3 w-full justify-between"
          >
            <Link to="/storage">
              管理存储配置
              <ArrowUpRight />
            </Link>
          </Button>

          <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-4 text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-3 shrink-0" />
            配置仅保存在当前浏览器，不会上传到第三方服务器。
          </p>
        </div>
      </div>
    </div>
  )
}

export function WelcomePage() {
  const [config] = useState(loadSupabaseConfig)
  const configured = Boolean(config.url && config.anonKey)

  return (
    <div>
      <section className="relative grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="visible"
          className="max-w-2xl"
        >
          <motion.div variants={fadeUp}>
            <Badge
              variant="outline"
              className="gap-2 rounded-full border-border bg-muted/40 py-1 pr-3 pl-2 text-xs font-normal text-foreground"
            >
              <span className="flex size-4 items-center justify-center rounded-full bg-foreground/10">
                <ShieldCheck className="size-2.5" />
              </span>
              本地优先 · 数据由你掌控
            </Badge>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            className="mt-6 text-4xl font-semibold tracking-[-0.045em] text-balance sm:text-5xl lg:text-6xl lg:leading-[1.08]"
          >
            你的空间，
            <span className="text-gradient block">简单就好。</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8"
          >
            配置 Supabase 数据存储、切换黑白主题。账号与密钥只保存在当前浏览器，
            不经过其他服务器。
          </motion.p>

          <motion.div
            variants={fadeUp}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Button
              asChild
              size="lg"
              className="group shadow-lg shadow-black/10 dark:shadow-black/45"
            >
              <Link to="/storage">
                配置 Supabase
                <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/settings">
                <Settings2 />
                打开设置
              </Link>
            </Button>
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground"
          >
            {['凭据保存在本机', '黑白主题', '响应式布局'].map((item) => (
              <span key={item} className="flex items-center gap-1.5">
                <span className="flex size-4 items-center justify-center rounded-full bg-foreground/10 text-foreground">
                  <Check className="size-2.5" />
                </span>
                {item}
              </span>
            ))}
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.12, ease: 'easeOut' }}
        >
          <LocalOverview config={config} configured={configured} />
        </motion.div>
      </section>

      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="mt-20 sm:mt-24"
      >
        <div className="max-w-2xl">
          <Badge
            variant="outline"
            className="mb-4 bg-background/50 text-muted-foreground"
          >
            <Sparkles />
            快速入口
          </Badge>
          <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
            只保留必要的功能
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
            存储、账号与界面设置集中在这里，其余空间留给你自己。
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {quickLinks.map((link, index) => {
            const Icon = link.icon

            return (
              <motion.div
                key={link.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.4,
                  delay: index * 0.05,
                  ease: 'easeOut',
                }}
              >
                <Link
                  to={link.to}
                  className="group flex h-full flex-col rounded-xl border border-border/70 bg-card/60 p-5 outline-none transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25 hover:shadow-xl hover:shadow-black/5 focus-visible:ring-2 focus-visible:ring-ring dark:hover:shadow-black/30"
                >
                  <div className="flex items-start justify-between">
                    <span className="flex size-10 items-center justify-center rounded-xl border border-border/60 bg-foreground/5">
                      <Icon className="size-5" />
                    </span>
                    <ArrowUpRight className="size-4 text-muted-foreground/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold">{link.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                    {link.description}
                  </p>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </motion.section>
    </div>
  )
}
