import type { LucideIcon } from 'lucide-react'
import {
  Blocks,
  Database,
  HardDrive,
  Home,
  Settings2,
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
  { label: '首页', to: '/', icon: Home, end: true },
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

      <div className="px-3 pb-4">
        <div className="flex items-center gap-2 rounded-xl border border-dashed bg-background/40 px-3 py-2.5 text-[11px] text-muted-foreground">
          <HardDrive className="size-3.5 shrink-0" />
          配置与凭据仅保存在本机
        </div>
      </div>
    </div>
  )
}
