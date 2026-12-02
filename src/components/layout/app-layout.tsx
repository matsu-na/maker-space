import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight, Menu, Plus } from 'lucide-react'
import { Link, useLocation, useOutlet } from 'react-router'

import { AppSidebar } from '@/components/layout/app-sidebar'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'

type PageMeta = {
  section: string
  title: string
}

const pageMeta: Record<string, PageMeta> = {
  '/': { section: '工作台', title: '欢迎' },
  '/projects': { section: '工作台', title: '项目' },
  '/library': { section: '工作台', title: '素材库' },
  '/storage': { section: '系统', title: 'Supabase 存储' },
  '/settings': { section: '系统', title: '设置' },
}

export function AppLayout() {
  const location = useLocation()
  const outlet = useOutlet()
  const [mobileOpen, setMobileOpen] = useState(false)

  const meta = pageMeta[location.pathname] ?? {
    section: 'Maker Space',
    title: '页面',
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
    <div className="min-h-svh overflow-x-clip bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r bg-sidebar lg:flex lg:flex-col">
        <AppSidebar />
      </aside>

      <div className="flex min-h-svh flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70 sm:px-6 lg:px-8">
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

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <span className="hidden sm:inline">Maker Space</span>
              <ChevronRight className="hidden size-3 sm:block" />
              <span>{meta.section}</span>
            </div>
            <p className="truncate text-sm font-semibold">{meta.title}</p>
          </div>

          <div className="flex items-center gap-1">
            <Button asChild size="sm" className="mr-1 hidden sm:inline-flex">
              <Link to="/projects">
                <Plus />
                新建项目
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="mr-1 sm:hidden"
            >
              <Link to="/projects" aria-label="新建项目">
                <Plus />
              </Link>
            </Button>

            <ThemeToggle />

            <div className="mx-1 hidden h-5 w-px bg-border sm:block" />

            <Link
              to="/settings"
              aria-label="打开个人设置"
              className="ml-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground shadow-sm outline-none ring-offset-background transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              MS
            </Link>
          </div>
        </header>

        <main className="relative flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] overflow-hidden">
            <div className="absolute top-[-280px] left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-foreground/[0.045] blur-3xl" />
          </div>

          <div className="mx-auto w-full max-w-6xl">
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
      </div>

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
