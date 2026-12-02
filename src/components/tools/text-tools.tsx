import { CaseSensitive, CopyCheck, Hash } from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  ToolButtonRow,
  ToolCard,
  ToolField,
  ToolOutput,
  ToolTextarea,
} from '@/components/tools/tool-card'
import { Button } from '@/components/ui/button'

export function TextStatsTool() {
  const [text, setText] = useState('')

  const stats = useMemo(() => {
    const chars = Array.from(text).length
    const charsNoSpace = Array.from(text.replace(/\s/g, '')).length
    const words = (text.trim().match(/[\u4e00-\u9fa5]|[A-Za-z0-9_'-]+/g) ?? [])
      .length
    const lines = text ? text.split(/\r\n|\r|\n/).length : 0
    const bytes = new TextEncoder().encode(text).length

    return { chars, charsNoSpace, words, lines, bytes }
  }, [text])

  const items = [
    { label: '字符数', value: stats.chars },
    { label: '不含空白', value: stats.charsNoSpace },
    { label: '词数', value: stats.words },
    { label: '行数', value: stats.lines },
    { label: '字节数', value: stats.bytes },
  ]

  return (
    <ToolCard
      icon={Hash}
      title="文本统计"
      description="字数、词数、行数与字节数"
    >
      <ToolTextarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={5}
        placeholder="在这里粘贴文本…"
      />
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((item) => (
          <div key={item.label} className="rounded-lg border bg-background/50 px-3 py-2">
            <p className="text-[11px] text-muted-foreground">{item.label}</p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums">
              {item.value.toLocaleString('zh-CN')}
            </p>
          </div>
        ))}
      </div>
    </ToolCard>
  )
}

type CaseStyle = 'camel' | 'pascal' | 'snake' | 'kebab' | 'upper' | 'lower'

function toWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[^a-zA-Z0-9\u4e00-\u9fa5]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

function convertCase(input: string, style: CaseStyle): string {
  const words = toWords(input)
  const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

  switch (style) {
    case 'camel':
      return words
        .map((word, index) => (index === 0 ? word.toLowerCase() : capital(word.toLowerCase())))
        .join('')
    case 'pascal':
      return words.map((word) => capital(word.toLowerCase())).join('')
    case 'snake':
      return words.map((word) => word.toLowerCase()).join('_')
    case 'kebab':
      return words.map((word) => word.toLowerCase()).join('-')
    case 'upper':
      return input.toUpperCase()
    case 'lower':
      return input.toLowerCase()
  }
}

const caseStyles: { value: CaseStyle; label: string }[] = [
  { value: 'camel', label: 'camelCase' },
  { value: 'pascal', label: 'PascalCase' },
  { value: 'snake', label: 'snake_case' },
  { value: 'kebab', label: 'kebab-case' },
  { value: 'upper', label: 'UPPERCASE' },
  { value: 'lower', label: 'lowercase' },
]

export function CaseConvertTool() {
  const [text, setText] = useState('')
  const [style, setStyle] = useState<CaseStyle>('camel')

  const result = useMemo(() => convertCase(text, style), [text, style])

  return (
    <ToolCard
      icon={CaseSensitive}
      title="命名风格转换"
      description="驼峰、下划线、短横线等互转"
    >
      <ToolField label="输入文本">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="例如：hello world / user_id"
          className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
        />
      </ToolField>
      <ToolField label="目标风格" className="mt-4">
        <ToolButtonRow>
          {caseStyles.map((item) => (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={style === item.value ? 'default' : 'outline'}
              onClick={() => setStyle(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </ToolButtonRow>
      </ToolField>
      <ToolOutput label="转换结果" value={result} rows={2} mono className="mt-4" />
    </ToolCard>
  )
}

export function DedupeTool() {
  const [text, setText] = useState('')
  const [ignoreBlank, setIgnoreBlank] = useState(true)

  const { result, removed } = useMemo(() => {
    const lines = text.split(/\r\n|\r|\n/)
    const seen = new Set<string>()
    const kept: string[] = []
    let removedCount = 0

    for (const line of lines) {
      if (ignoreBlank && line.trim() === '') continue
      if (seen.has(line)) {
        removedCount += 1
        continue
      }
      seen.add(line)
      kept.push(line)
    }

    return { result: kept.join('\n'), removed: removedCount }
  }, [text, ignoreBlank])

  return (
    <ToolCard
      icon={CopyCheck}
      title="文本去重"
      description="按行去重并保留原有顺序"
    >
      <ToolTextarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={5}
        placeholder="每行一条，粘贴后自动去重…"
      />
      <div className="mt-3 flex items-center justify-between gap-2">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={ignoreBlank}
            onChange={(event) => setIgnoreBlank(event.target.checked)}
            className="size-3.5 accent-foreground"
          />
          忽略空行
        </label>
        <span className="text-[11px] text-muted-foreground">
          已移除 {removed} 行
        </span>
      </div>
      <ToolOutput label="去重结果" value={result} rows={5} className="mt-4" />
    </ToolCard>
  )
}
