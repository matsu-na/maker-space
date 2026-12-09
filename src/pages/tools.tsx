import { ArrowUpRight, Search, SearchX, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toolsByKey, toolPath, type ToolInfo } from '@/lib/tool-registry'

const idvPredictor = toolsByKey.get('idv-predict')
const listedTools: ToolInfo[] = idvPredictor ? [idvPredictor] : []

function matchesTool(tool: ToolInfo, terms: string[]) {
  const haystack = [tool.title, tool.description, ...tool.tags]
    .join(' ')
    .toLowerCase()
  return terms.every((term) => haystack.includes(term))
}

export function ToolsPage() {
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  const visible = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (terms.length === 0) return listedTools
    return listedTools.filter((tool) => matchesTool(tool, terms))
  }, [query])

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

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground/80 uppercase">
            Utilities
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">工具箱</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            本地计算与云端历史查询的小工具，配置只保存在浏览器。
          </p>
        </div>
        <Badge variant="outline" className="gap-1.5 rounded-full px-3 py-1">
          <span className="size-1.5 rounded-full bg-foreground" />
          {listedTools.length} 个工具
        </Badge>
      </div>

      <div className="mt-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setQuery('')
                event.currentTarget.blur()
              }
            }}
            placeholder="搜索工具名称、描述或标签…"
            aria-label="搜索工具"
            className="h-11 rounded-xl bg-card pr-24 pl-10 shadow-xs"
          />
          <div className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-2">
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  searchRef.current?.focus()
                }}
                aria-label="清空搜索"
                className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : (
              <kbd className="rounded-md border bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                /
              </kbd>
            )}
          </div>
        </div>
        <p className="mt-2.5 text-xs text-muted-foreground">
          {query ? `找到 ${visible.length} 个结果` : '点击任意卡片，进入工具页面'}
        </p>
      </div>

      {visible.length > 0 ? (
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {visible.map((tool) => {
            const Icon = tool.icon

            return (
              <Link
                key={tool.key}
                to={toolPath(tool.key)}
                className="group relative flex flex-col rounded-xl border border-border/70 bg-card/70 p-3.5 shadow-xs outline-none transition-all hover:-translate-y-0.5 hover:border-foreground/25 hover:bg-card hover:shadow-lg focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-start justify-between">
                  <span className="flex size-9 items-center justify-center rounded-lg border bg-muted/50 transition-colors group-hover:bg-foreground group-hover:text-background">
                    <Icon className="size-4" />
                  </span>
                  <ArrowUpRight className="size-3.5 text-muted-foreground/40 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 group-hover:text-foreground" />
                </div>

                <h2 className="mt-2.5 text-sm font-semibold tracking-tight">
                  {tool.title}
                </h2>
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                  {tool.description}
                </p>

                <div className="mt-auto flex flex-wrap gap-1 pt-2.5">
                  {tool.tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="h-5 rounded-md bg-muted px-1.5 text-[10px] font-medium text-muted-foreground"
                    >
                      {tag}
                    </Badge>
                  ))}
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="mt-4 flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed bg-card/40 p-5 text-center">
          <span className="flex size-10 items-center justify-center rounded-xl border bg-background">
            <SearchX className="size-5 text-muted-foreground" />
          </span>
          <p className="mt-3 text-sm font-medium">没有找到匹配的工具</p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            换个关键词试试，比如「第五人格」「预测」或「数据」。
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setQuery('')
              searchRef.current?.focus()
            }}
          >
            清空搜索
          </Button>
        </div>
      )}
    </div>
  )
}
