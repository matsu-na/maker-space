import { ArrowLeft, ArrowRight, Wrench } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { ToolCardPage } from '@/components/tools/tool-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  toolPath,
  tools,
  toolsByKey,
  type ToolInfo,
} from '@/lib/tool-registry'
import { cn } from '@/lib/utils'

function ToolNavLink({
  tool,
  direction,
}: {
  tool: ToolInfo | null
  direction: 'prev' | 'next'
}) {
  if (!tool) return <div />

  const Icon = direction === 'prev' ? ArrowLeft : ArrowRight

  return (
    <Link
      to={toolPath(tool.key)}
      className={cn(
        'group flex min-h-[72px] flex-col justify-center rounded-xl border px-4 py-3 text-sm transition-colors hover:bg-accent/50',
        direction === 'next' && 'sm:items-end sm:text-right',
      )}
    >
      <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        {direction === 'prev' && <Icon className="size-3" />}
        {direction === 'prev' ? '上一个工具' : '下一个工具'}
        {direction === 'next' && <Icon className="size-3" />}
      </span>
      <span className="mt-1 truncate font-medium">{tool.title}</span>
    </Link>
  )
}

export function ToolDetailPage() {
  const { toolKey } = useParams()
  const tool = toolKey ? toolsByKey.get(toolKey) : undefined

  if (!tool) {
    return (
      <div className="mx-auto flex min-h-[58vh] w-full max-w-4xl flex-col items-center justify-center text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl border bg-card text-muted-foreground">
          <Wrench className="size-6" />
        </span>
        <h1 className="mt-5 text-xl font-semibold tracking-tight">
          找不到这个工具
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          它可能已被移除，或者链接中的名称不正确。
        </p>
        <Button asChild variant="outline" className="mt-6 gap-2">
          <Link to="/tools">
            <ArrowLeft className="size-4" />
            返回工具箱
          </Link>
        </Button>
      </div>
    )
  }

  const Icon = tool.icon
  const ToolComponent = tool.component
  const index = tools.findIndex((item) => item.key === tool.key)
  const prev = index > 0 ? tools[index - 1] : null
  const next = index < tools.length - 1 ? tools[index + 1] : null

  return (
    <div className="mx-auto w-full max-w-4xl">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 gap-2 text-muted-foreground"
      >
        <Link to="/tools">
          <ArrowLeft className="size-3.5" />
          全部工具
        </Link>
      </Button>

      <div className="mt-5 flex flex-col gap-5 rounded-2xl border bg-card p-6 shadow-xs sm:flex-row sm:items-center">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-muted/50">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold tracking-tight">{tool.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{tool.description}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tool.tags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className="h-5 rounded-md bg-muted px-2 text-[10px] font-medium text-muted-foreground"
              >
                {tag}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border bg-card p-5 shadow-xs sm:p-6">
        <ToolCardPage>
          <ToolComponent />
        </ToolCardPage>
      </div>

      <nav className="mt-8 grid gap-3 border-t pt-6 sm:grid-cols-2">
        <ToolNavLink tool={prev} direction="prev" />
        <ToolNavLink tool={next} direction="next" />
      </nav>
    </div>
  )
}
