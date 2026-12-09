import type { ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowUpRight,
  Compass,
  ExternalLink,
  Search,
  SearchX,
  TriangleAlert,
  X,
} from 'lucide-react'
import { Link } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  loadNavigation,
  matchesNavigationPage,
  type NavigationCategory,
  type NavigationData,
  type NavigationPage,
} from '@/lib/navigation'
import { resolveNavigationIcon } from '@/lib/navigation-icons'
import { cn } from '@/lib/utils'

/** 通过 props 传入图标组件，避免在渲染过程中新建组件。 */
function NavIcon({
  icon: Component,
  className,
}: {
  icon: LucideIcon
  className?: string
}) {
  return <Component className={className} />
}

function PageCard({ page }: { page: NavigationPage }) {
  const Icon = resolveNavigationIcon(page.icon)
  const external = page.type === 'external'
  const newTab = page.newTab ?? external
  const TargetIcon = external ? ExternalLink : ArrowUpRight

  const content = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-muted/50 transition-colors group-hover:border-foreground/10 group-hover:bg-background group-hover:text-foreground">
        <NavIcon icon={Icon} className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold leading-5 tracking-tight">
          {page.title}
        </span>
        <span className="block truncate text-xs leading-4 text-muted-foreground">
          {page.description || page.url}
        </span>
      </span>
      <NavIcon
        icon={TargetIcon}
        className={cn(
          'size-3.5 shrink-0 text-muted-foreground/40 transition-all',
          'group-hover:translate-x-0.5 group-hover:text-foreground',
          external ? 'group-hover:-translate-y-0.5' : '',
        )}
      />
    </>
  )

  const className = cn(
    'group flex items-center gap-3 rounded-xl border border-border/70 bg-card/70 p-3 shadow-xs outline-none transition-all duration-200',
    'hover:-translate-y-0.5 hover:border-foreground/25 hover:bg-card hover:shadow-lg focus-visible:ring-2 focus-visible:ring-ring',
  )

  if (external) {
    return (
      <a
        href={page.url}
        target={newTab ? '_blank' : undefined}
        rel={newTab ? 'noopener noreferrer' : undefined}
        title={page.url}
        className={className}
      >
        {content}
      </a>
    )
  }

  return (
    <Link to={page.url} title={page.url} className={className}>
      {content}
    </Link>
  )
}

function CategorySection({ category }: { category: NavigationCategory }) {
  const Icon = resolveNavigationIcon(category.icon)

  return (
    <section>
      <div className="mb-3 flex items-center gap-2 border-b border-border/70 pb-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted/50">
          <NavIcon icon={Icon} className="size-4" />
        </span>
        <h2 className="text-sm font-semibold tracking-tight">{category.title}</h2>
        {category.description && (
          <span className="hidden truncate text-xs text-muted-foreground sm:inline">
            · {category.description}
          </span>
        )}
        <Badge
          variant="outline"
          className="ml-auto shrink-0 rounded-full px-2 py-0 text-[10px] font-normal text-muted-foreground"
        >
          {category.pages.length}
        </Badge>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {category.pages.map((page) => (
          <PageCard key={`${page.title}-${page.url}`} page={page} />
        ))}
      </div>
    </section>
  )
}

function LoadingState() {
  return (
    <div className="space-y-6" aria-label="正在加载导航">
      {[0, 1, 2].map((section) => (
        <div key={section}>
          <div className="mb-3 h-8 w-32 animate-pulse rounded-lg border-b bg-muted/50" />
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {[0, 1, 2, 3].map((card) => (
              <div
                key={card}
                className="h-16 animate-pulse rounded-xl border bg-muted/50"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function FeedbackState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed bg-card/40 p-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl border bg-background text-muted-foreground">
        {icon}
      </span>
      <p className="mt-4 text-sm font-medium">{title}</p>
      <p className="mt-1.5 max-w-sm text-xs leading-5 text-muted-foreground">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function WelcomePage() {
  const [data, setData] = useState<NavigationData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [loadedKey, setLoadedKey] = useState(-1)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const loading = loadedKey !== reloadKey

  useEffect(() => {
    const controller = new AbortController()

    loadNavigation(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setData(result)
        setError(null)
        setLoadedKey(reloadKey)
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        setError(cause instanceof Error ? cause.message : '导航配置加载失败')
        setLoadedKey(reloadKey)
      })

    return () => controller.abort()
  }, [reloadKey])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const isTyping =
        target?.isContentEditable ||
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA'

      if (isTyping || event.key !== '/') return
      event.preventDefault()
      searchRef.current?.focus()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const visibleCategories = useMemo(() => {
    if (!data) return []

    const searchTerms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    return data.categories
      .map((category) => ({
        ...category,
        pages: category.pages.filter((page) =>
          matchesNavigationPage(page, category, searchTerms),
        ),
      }))
      .filter((category) => category.pages.length > 0)
  }, [data, query])

  const total = data?.categories.reduce((sum, group) => sum + group.pages.length, 0) ?? 0
  const visibleTotal = visibleCategories.reduce((sum, group) => sum + group.pages.length, 0)
  const clearSearch = () => {
    setQuery('')
    searchRef.current?.focus()
  }

  return (
    <div className="w-full">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge
            variant="outline"
            className="bg-background/50 text-muted-foreground"
          >
            <Compass className="size-3.5" />
            站点导航
          </Badge>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {data?.title ?? '导航'}
          </h1>
          {data?.description && (
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {data.description}
            </p>
          )}
        </div>
        {!loading && !error && (
          <Badge variant="outline" className="rounded-full px-3 py-1">
            {total} 个页面
          </Badge>
        )}
      </header>

      <div className="relative mt-7">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={searchRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              clearSearch()
              event.currentTarget.blur()
            }
          }}
          placeholder="搜索页面、描述或地址…"
          aria-label="搜索导航页面"
          className="h-11 rounded-xl bg-card pr-24 pl-10 shadow-xs"
        />
        <div className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-2">
          {query && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="清空搜索"
              className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
          <kbd className="rounded-md border bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
            /
          </kbd>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {query ? `找到 ${visibleTotal} 个结果` : '点击任意卡片快速跳转，按 / 聚焦搜索'}
      </p>

      <div className="mt-5">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <FeedbackState
            icon={<TriangleAlert className="size-5" />}
            title="导航配置加载失败"
            description={`${error}。请检查 public/navigation.json 是否存在且为合法 JSON。`}
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                重新加载
              </Button>
            }
          />
        ) : visibleCategories.length === 0 ? (
          <FeedbackState
            icon={<SearchX className="size-5" />}
            title="没有找到匹配的页面"
            description="换个关键词试试，也可以搜索拼音首字母或页面地址。"
            action={
              <Button type="button" variant="outline" size="sm" onClick={clearSearch}>
                清空搜索
              </Button>
            }
          />
        ) : (
          <div className="space-y-6">
            {visibleCategories.map((category) => (
              <CategorySection key={category.title} category={category} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
