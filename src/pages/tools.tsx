import { FileType2, Link2, Shuffle, Type } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import {
  Base64Tool,
  HashTool,
  JsonTool,
  TimestampTool,
  UrlTool,
} from '@/components/tools/data-tools'
import {
  ColorTool,
  PasswordTool,
  UuidTool,
} from '@/components/tools/generator-tools'
import {
  CaseConvertTool,
  DedupeTool,
  TextStatsTool,
} from '@/components/tools/text-tools'
import { Badge } from '@/components/ui/badge'

type Category = {
  id: string
  label: string
  icon: typeof Type
  tools: {
    key: string
    node: ReactNode
  }[]
}

const categories: Category[] = [
  {
    id: 'text',
    label: '文本',
    icon: Type,
    tools: [
      { key: 'stats', node: <TextStatsTool /> },
      { key: 'case', node: <CaseConvertTool /> },
      { key: 'dedupe', node: <DedupeTool /> },
    ],
  },
  {
    id: 'encode',
    label: '编码',
    icon: FileType2,
    tools: [
      { key: 'base64', node: <Base64Tool /> },
      { key: 'url', node: <UrlTool /> },
    ],
  },
  {
    id: 'dev',
    label: '开发',
    icon: Link2,
    tools: [
      { key: 'json', node: <JsonTool /> },
      { key: 'timestamp', node: <TimestampTool /> },
      { key: 'hash', node: <HashTool /> },
    ],
  },
  {
    id: 'generate',
    label: '生成',
    icon: Shuffle,
    tools: [
      { key: 'password', node: <PasswordTool /> },
      { key: 'uuid', node: <UuidTool /> },
      { key: 'color', node: <ColorTool /> },
    ],
  },
]

export function ToolsPage() {
  const [active, setActive] = useState<string>('all')
  const visible =
    active === 'all'
      ? categories
      : categories.filter((category) => category.id === active)

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            本地运行，数据不会离开你的浏览器。
          </p>
        </div>
        <Badge variant="outline" className="gap-1.5 rounded-full px-3 py-1">
          <span className="size-1.5 rounded-full bg-foreground" />
          11 个工具
        </Badge>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActive('all')}
          className={
            active === 'all'
              ? 'rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground'
              : 'rounded-lg border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground'
          }
        >
          全部
        </button>
        {categories.map((category) => {
          const Icon = category.icon
          const isActive = active === category.id

          return (
            <button
              key={category.id}
              type="button"
              onClick={() => setActive(category.id)}
              className={
                isActive
                  ? 'inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground'
                  : 'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground'
              }
            >
              <Icon className="size-3.5" />
              {category.label}
            </button>
          )
        })}
      </div>

      <div className="mt-6 space-y-10">
        {visible.map((category) => (
          <section key={category.id}>
            <div className="mb-4 flex items-center gap-3">
              <h2 className="text-sm font-semibold tracking-tight">
                {category.label}工具
              </h2>
              <span className="h-px flex-1 bg-border" />
              <span className="text-[11px] text-muted-foreground">
                {category.tools.length} 个
              </span>
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
              {category.tools.map((tool) => (
                <div key={tool.key}>{tool.node}</div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
