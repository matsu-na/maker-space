import type { Variants } from 'motion/react'
import { motion } from 'motion/react'
import {
  ArrowRight,
  ArrowUpRight,
  Atom,
  Boxes,
  BookOpen,
  Check,
  Component,
  Layers3,
  Lightbulb,
  Palette,
  Plus,
  Route,
  Shapes,
  Sparkles,
  Waves,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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

type Feature = {
  title: string
  description: string
  icon: LucideIcon
  tags: string[]
  accent: string
}

const features: Feature[] = [
  {
    title: 'React + TypeScript',
    description: '组件化开发与完整类型提示，让每一次重构都更有底气。',
    icon: Atom,
    tags: ['React 19', 'Type safety'],
    accent: 'bg-foreground/5 text-foreground',
  },
  {
    title: 'Tailwind CSS 4',
    description: '基于设计变量的样式系统，内置亮色、暗色主题与响应式工具。',
    icon: Palette,
    tags: ['Design tokens', 'Dark mode'],
    accent: 'bg-foreground/10 text-foreground',
  },
  {
    title: 'shadcn/ui',
    description: '组件代码直接进入项目，按需修改，不被第三方样式束缚。',
    icon: Component,
    tags: ['Radix UI', 'Own the code'],
    accent: 'bg-foreground/5 text-foreground',
  },
  {
    title: 'React Router',
    description: '嵌套路由与共享 Layout 已经接好，新增页面只需一行配置。',
    icon: Route,
    tags: ['Nested routes', 'Layout'],
    accent: 'bg-foreground/10 text-foreground',
  },
  {
    title: 'Lucide Icons',
    description: '风格统一的线性图标库，按需导入，保持界面干净利落。',
    icon: Shapes,
    tags: ['SVG icons', 'Tree-shakeable'],
    accent: 'bg-foreground/5 text-foreground',
  },
  {
    title: 'Motion',
    description: '页面过渡与微交互已经预留，让操作反馈自然又有节奏。',
    icon: Waves,
    tags: ['Animations', 'Micro-interactions'],
    accent: 'bg-foreground/10 text-foreground',
  },
]

type ProjectRowProps = {
  icon: LucideIcon
  title: string
  progress: number
  accent: string
}

function ProjectRow({ icon: Icon, title, progress, accent }: ProjectRowProps) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-lg',
          accent,
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate font-medium">{title}</span>
          <span className="text-muted-foreground">{progress}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.9, delay: 0.55, ease: 'easeOut' }}
            className="h-full rounded-full bg-primary"
          />
        </div>
      </div>
    </div>
  )
}

function WorkspacePreview() {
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
            <Sparkles className="size-3" />
            工作台预览
          </span>
          <Badge
            variant="outline"
            className="border-foreground/15 bg-foreground/5 text-[9px] text-foreground"
          >
            Live
          </Badge>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                工作台 · 今天
              </p>
              <h3 className="mt-1 text-base font-semibold tracking-tight">
                今天，做点什么？
              </h3>
            </div>
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Sparkles className="size-4" />
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link
              to="/projects"
              className="group rounded-xl border border-primary/10 bg-primary p-3 text-primary-foreground shadow-lg shadow-black/10 outline-none transition-all hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card dark:shadow-black/40"
            >
              <span className="flex size-7 items-center justify-center rounded-lg bg-white/15 transition-transform group-hover:scale-105">
                <Plus className="size-4" />
              </span>
              <p className="mt-2 text-xs font-medium">新建项目</p>
              <p className="mt-0.5 text-[10px] text-primary-foreground/65">
                从空白开始
              </p>
            </Link>
            <Link
              to="/library"
              className="group rounded-xl border bg-background/60 p-3 outline-none transition-colors hover:bg-background focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex size-7 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:text-foreground">
                <Layers3 className="size-4" />
              </span>
              <p className="mt-2 text-xs font-medium">浏览模板</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                12 个起点
              </p>
            </Link>
          </div>

          <div className="mt-3 rounded-2xl border bg-background/60 p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium">进行中的项目</p>
              <Badge
                variant="secondary"
                className="h-5 px-1.5 text-[10px] text-muted-foreground"
              >
                2 个
              </Badge>
            </div>
            <div className="mt-3 space-y-3">
              <ProjectRow
                icon={Lightbulb}
                title="光感桌面灯"
                progress={68}
                accent="bg-foreground/10 text-foreground"
              />
              <ProjectRow
                icon={Boxes}
                title="模块化收纳架"
                progress={42}
                accent="bg-foreground/5 text-foreground"
              />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border bg-background/60 p-3">
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <Zap className="size-3" />
                构建用时
              </div>
              <p className="mt-1 text-lg font-semibold tracking-tight">1.2s</p>
            </div>
            <div className="rounded-xl border bg-background/60 p-3">
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <Check className="size-3" />
                类型检查
              </div>
              <p className="mt-1 text-lg font-semibold tracking-tight">
                0 errors
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function WelcomePage() {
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
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-foreground/40 opacity-70" />
                <span className="relative inline-flex size-2 rounded-full bg-foreground" />
              </span>
              现代创作模板 · v1.0
            </Badge>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            className="mt-6 text-4xl font-semibold tracking-[-0.045em] text-balance sm:text-5xl lg:text-6xl lg:leading-[1.08]"
          >
            让每个点子，
            <span className="text-gradient block">都有地方生长。</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8"
          >
            一个为创作者准备的现代前端底座。React、TypeScript、Tailwind 与
            shadcn/ui 已全部就位，你只需要带来想法。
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
              <Link to="/projects">
                开始创建
                <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a
                href="https://ui.shadcn.com/docs"
                target="_blank"
                rel="noreferrer"
              >
                <BookOpen />
                浏览组件文档
              </a>
            </Button>
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground"
          >
            {['TypeScript 就绪', '响应式 Layout', '明暗主题切换'].map(
              (item) => (
                <span key={item} className="flex items-center gap-1.5">
                  <span className="flex size-4 items-center justify-center rounded-full bg-foreground/10 text-foreground">
                    <Check className="size-2.5" />
                  </span>
                  {item}
                </span>
              ),
            )}
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.12, ease: 'easeOut' }}
        >
          <WorkspacePreview />
        </motion.div>
      </section>

      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="mt-20 sm:mt-24"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <Badge
              variant="outline"
              className="mb-4 bg-background/50 text-muted-foreground"
            >
              <Shapes />
              技术栈
            </Badge>
            <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
              一套真正能开工的底座
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
              不只是一个空项目。常用的路由、主题、组件与动效已经配置完成，
              把时间留给真正重要的东西：你的作品。
            </p>
          </div>
          <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
            <span className="size-1.5 rounded-full bg-foreground" />
            依赖已安装
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon

            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.4,
                  delay: index * 0.05,
                  ease: 'easeOut',
                }}
              >
                <Card className="group h-full gap-0 border-border/70 bg-card/60 py-0 shadow-none transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25 hover:shadow-xl hover:shadow-black/5 dark:hover:shadow-black/30">
                  <CardContent className="flex h-full flex-col p-5">
                    <div className="flex items-start justify-between">
                      <span
                        className={cn(
                          'flex size-10 items-center justify-center rounded-xl border border-border/60',
                          feature.accent,
                        )}
                      >
                        <Icon className="size-5" />
                      </span>
                      <ArrowUpRight className="size-4 text-muted-foreground/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                      {feature.description}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-1.5 pt-1">
                      {feature.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-muted px-2 py-1 text-[10px] font-medium text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative mt-20 overflow-hidden rounded-3xl bg-primary px-6 py-10 text-primary-foreground shadow-2xl shadow-black/10 sm:px-10 sm:py-12 dark:shadow-black/50"
      >
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-10 mix-blend-overlay" />
        <div className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full border border-primary-foreground/10" />
        <div className="pointer-events-none absolute -right-4 -bottom-24 size-72 rounded-full border border-primary-foreground/10" />

        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-xs font-medium text-primary-foreground/75">
              <Sparkles className="size-3.5" />
              Ready to build
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
              模板已经就绪，故事由你续写。
            </h2>
            <p className="mt-2 text-sm leading-6 text-primary-foreground/75">
              从欢迎页出发，添加页面、接入数据、打磨细节，把你的想法变成真实的产品。
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row lg:shrink-0">
            <Button
              asChild
              size="lg"
              className="bg-background text-foreground shadow-none hover:bg-background/90"
            >
              <Link to="/projects">
                打开工作台
                <ArrowRight />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-primary-foreground/25 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground dark:bg-primary-foreground/10"
            >
              <Link to="/settings">个性化设置</Link>
            </Button>
          </div>
        </div>
      </motion.section>
    </div>
  )
}
