import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import {
  BookOpen,
  CalendarCheck,
  Database,
  FileQuestion,
  Home,
  Menu,
  Settings2,
  Wrench,
} from 'lucide-react'
import { useLocation, useOutlet } from 'react-router'

import { AppSidebar } from '@/components/layout/app-sidebar'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type PageMeta = {
  title: string
  icon: LucideIcon
}

const pageMeta: Record<string, PageMeta> = {
  '/': { title: '首页', icon: Home },
  '/checkin': { title: '打卡图', icon: CalendarCheck },
  '/tools': { title: '工具箱', icon: Wrench },
  '/docs': { title: '文档', icon: BookOpen },
  '/storage': { title: 'Supabase 存储', icon: Database },
  '/settings': { title: '设置', icon: Settings2 },
}

const fallbackMeta: PageMeta = { title: '页面', icon: FileQuestion }

function findPageMeta(pathname: string) {
  const direct = pageMeta[pathname]
  if (direct) return direct

  const docsMeta = pageMeta['/docs']
  if (docsMeta && pathname.startsWith('/docs/')) return docsMeta

  return fallbackMeta
}

const SIDEBAR_STORAGE_KEY = 'maker-space-sidebar-collapsed'

function readSidebarCollapsed() {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export function AppLayout() {
  const location = useLocation()
  const outlet = useOutlet()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    readSidebarCollapsed,
  )

  const meta = findPageMeta(location.pathname)
  const PageIcon = meta.icon
  const isDocDetail = location.pathname.startsWith('/docs/')

  const toggleSidebar = () => {
    setSidebarCollapsed((current) => {
      const next = !current

      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next))
      } catch {
        // 存储不可用时仅保留本次会话的状态。
      }

      return next
    })
  }

  useEffect(() => {
    document.title = `${meta.title} · Maker Space`
  }, [meta.title])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  useEffect(() => {
    if (!mobileOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [mobileOpen])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="flex min-h-svh overflow-x-clip bg-background">
      <aside
        className={cn(
          'sticky top-0 hidden h-svh shrink-0 flex-col overflow-hidden border-r bg-sidebar transition-[width] duration-300 ease-out lg:flex',
          sidebarCollapsed ? 'w-16' : 'w-64',
        )}
        aria-label="侧边栏"
      >
        <AppSidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebar}
        />
      </aside>

      <main className="relative min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] overflow-hidden">
          <div className="absolute top-[-280px] left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-foreground/[0.045] blur-3xl" />
        </div>

        <div
          className={cn(
            'mx-auto w-full',
            isDocDetail ? 'max-w-[1440px]' : 'max-w-6xl',
          )}
        >
          {!isDocDetail && (
            <div className="mb-8 flex items-center gap-3">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setMobileOpen(true)}
                aria-label="打开菜单"
                className="-ml-1 lg:hidden"
              >
                <Menu />
              </Button>

              <PageIcon
                className="size-5 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <h1 className="min-w-0 flex-1 truncate text-xl font-semibold tracking-tight">
                {meta.title}
              </h1>

              <div className="lg:hidden">
                <ThemeToggle />
              </div>
            </div>
          )}

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              {outlet}
            </motion.div>
          </AnimatePresence>

          <footer className="mt-16 flex flex-col gap-2 border-t pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>由 React、Vite 与 Tailwind CSS 驱动</p>
            <p>Maker Space · 2026</p>
          </footer>
        </div>
      </main>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.button
              key="mobile-overlay"
              type="button"
              aria-label="关闭菜单"
              onClick={() => setMobileOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 cursor-default bg-black/45 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              key="mobile-sidebar"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 z-50 w-[288px] border-r bg-sidebar shadow-2xl lg:hidden"
              aria-label="主菜单"
            >
              <AppSidebar
                onNavigate={() => setMobileOpen(false)}
                onClose={() => setMobileOpen(false)}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
