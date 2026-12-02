import type { LucideIcon } from 'lucide-react'
import {
  ArrowUpRight,
  Blocks,
  Database,
  FolderKanban,
  Home,
  Layers3,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react'
import { Link, NavLink } from 'react-router'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type NavItem = {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
}

const workspaceNav: NavItem[] = [
  { label: '欢迎', to: '/', icon: Home, end: true },
  { label: '项目', to: '/projects', icon: FolderKanban },
  { label: '素材库', to: '/library', icon: Layers3 },
]

const systemNav: NavItem[] = [
  { label: '存储', to: '/storage', icon: Database },
  { label: '设置', to: '/settings', icon: Settings2 },
]

type AppSidebarProps = {
  onNavigate?: () => void
  onClose?: () => void
}

function NavigationGroup({
  label,
  items,
  onNavigate,
}: {
  label: string
  items: NavItem[]
  onNavigate?: () => void
}) {
  return (
    <div>
      <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground/80 uppercase">
        {label}
      </p>
      <div className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn(
                      'size-4 transition-colors',
                      isActive
                        ? 'text-primary'
                        : 'text-muted-foreground group-hover:text-sidebar-accent-foreground',
                    )}
                  />
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="ml-auto size-1.5 rounded-full bg-primary" />
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </div>
    </div>
  )
}

export function AppSidebar({ onNavigate, onClose }: AppSidebarProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between px-4">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-black/10 dark:shadow-black/50">
            <Blocks className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold tracking-tight">
              Maker Space
            </span>
            <span className="block text-[11px] text-muted-foreground">
              创作工作台
            </span>
          </span>
        </Link>
        {onClose && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="关闭菜单"
            className="ml-2 shrink-0"
          >
            <X />
          </Button>
        )}
      </div>

      <div className="px-3 pb-2">
        <div className="flex items-center gap-2.5 rounded-xl border bg-background/70 p-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground/5 text-foreground">
            <Layers3 className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium">个人工作区</p>
            <p className="text-[11px] text-muted-foreground">本地模板</p>
          </div>
          <span className="rounded-full border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            Beta
          </span>
        </div>
      </div>

      <nav className="scrollbar-none flex-1 space-y-6 overflow-y-auto px-3 py-3">
        <NavigationGroup
          label="工作台"
          items={workspaceNav}
          onNavigate={onNavigate}
        />
        <NavigationGroup
          label="系统"
          items={systemNav}
          onNavigate={onNavigate}
        />
      </nav>

      <div className="px-3 pb-3">
        <div className="relative overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/10 via-primary/[0.04] to-transparent p-3.5">
          <div className="pointer-events-none absolute -top-8 -right-8 size-24 rounded-full bg-primary/15 blur-2xl" />
          <div className="relative">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="size-4 text-primary" />
              模板已就绪
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              路由、主题与组件都已配置好，直接开始创作。
            </p>
            <Button
              asChild
              size="sm"
              variant="secondary"
              className="mt-3 w-full justify-between"
            >
              <Link to="/projects" onClick={onNavigate}>
                浏览项目
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="border-t p-3">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground shadow-sm">
            MS
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">Maker</p>
            <p className="truncate text-xs text-muted-foreground">
              hello@maker.space
            </p>
          </div>
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="shrink-0 text-muted-foreground"
          >
            <Link to="/settings" onClick={onNavigate} aria-label="打开设置">
              <Settings2 />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
