import { ArrowLeft, Wrench } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { ToolCardPage } from '@/components/tools/tool-card'
import { Button } from '@/components/ui/button'
import { toolsByKey } from '@/lib/tool-registry'

export function ToolDetailPage() {
  const { toolKey } = useParams()
  const tool = toolKey ? toolsByKey.get(toolKey) : undefined

  if (!tool) {
    return (
      <div className="flex min-h-[58vh] w-full flex-col items-center justify-center text-center">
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

  const ToolComponent = tool.component

  return (
    <ToolCardPage>
      <ToolComponent />
    </ToolCardPage>
  )
}
