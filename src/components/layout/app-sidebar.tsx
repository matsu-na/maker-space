import type { LucideIcon } from 'lucide-react'
import {
  Blocks,
  BookOpen,
  CalendarCheck,
  Database,
  HardDrive,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  Wrench,
  X,
} from 'lucide-react'
import { Link, NavLink } from 'react-router'

import { ThemeToggle } from '@/components/theme-toggle'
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
  { label: '打卡图', to: '/checkin', icon: CalendarCheck },
  { label: '工具箱', to: '/tools', icon: Wrench },
  { label: '文档', to: '/docs', icon: BookOpen },
]

const systemNav: NavItem[] = [
  { label: '存储', to: '/storage', icon: Database },
  { label: '设置', to: '/settings', icon: Settings2 },
]

type AppSidebarProps = {
  collapsed?: boolean
  onToggleCollapse?: () => void
  onNavigate?: () => void
  onClose?: () => void
}

function NavigationGroup({
  label,
  items,
  collapsed,
  onNavigate,
}: {
  label: string
  items: NavItem[]
  collapsed: boolean
  onNavigate?: () => void
}) {
  return (
    <div>
      {collapsed ? (
        <span className="sr-only">{label}</span>
      ) : (
        <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground/80 uppercase">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              aria-label={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center rounded-lg text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                  collapsed ? 'h-10 justify-center px-0' : 'gap-3 px-3 py-2',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
                  )}
                  <Icon
                    className={cn(
                      'size-4 shrink-0 transition-colors',
                      isActive
                        ? 'text-primary'
                        : 'text-muted-foreground group-hover:text-sidebar-accent-foreground',
                    )}
                  />
                  {collapsed ? null : (
                    <span className="truncate">{item.label}</span>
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

export function AppSidebar({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  onClose,
}: AppSidebarProps) {
  return (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b',
          collapsed ? 'justify-center px-2' : 'gap-2 px-3',
        )}
      >
        {collapsed ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            aria-label="展开侧边栏"
            title="展开侧边栏"
            className="size-9"
          >
            <PanelLeftOpen />
          </Button>
        ) : (
          <>
            <Link
              to="/"
              onClick={onNavigate}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
            {onToggleCollapse && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onToggleCollapse}
                aria-label="折叠侧边栏"
                title="折叠侧边栏"
                className="shrink-0"
              >
                <PanelLeftClose />
              </Button>
            )}
            {onClose && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onClose}
                aria-label="关闭菜单"
                className="shrink-0"
              >
                <X />
              </Button>
            )}
          </>
        )}
      </div>

      <nav
        className={cn(
          'scrollbar-none flex-1 space-y-6 overflow-y-auto py-4',
          collapsed ? 'px-2' : 'px-3',
        )}
      >
        <NavigationGroup
          label="工作台"
          items={workspaceNav}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
        <NavigationGroup
          label="系统"
          items={systemNav}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
      </nav>

      <div
        className={cn(
          'flex flex-col gap-3 pb-4',
          collapsed ? 'px-2' : 'px-3',
        )}
      >
        {collapsed ? (
          <div
            title="配置与凭据仅保存在本机"
            className="flex h-9 items-center justify-center rounded-lg border border-dashed bg-background/40 text-muted-foreground"
          >
            <HardDrive className="size-3.5 shrink-0" />
            <span className="sr-only">配置与凭据仅保存在本机</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-dashed bg-background/40 px-3 py-2.5 text-[11px] text-muted-foreground">
            <HardDrive className="size-3.5 shrink-0" />
            配置与凭据仅保存在本机
          </div>
        )}

        {!onClose && (
          <div
            className={cn(
              'flex',
              collapsed ? 'justify-center' : 'justify-start',
            )}
          >
            <ThemeToggle />
          </div>
        )}
      </div>
    </div>
  )
}
