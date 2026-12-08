import type { LucideIcon } from 'lucide-react'
import { Check, Copy } from 'lucide-react'
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const ToolCardContext = createContext({ showHeader: true })

/** 独立工具页使用：隐藏工具内部卡片的标题栏，避免与页面标题重复。 */
export function ToolCardPage({ children }: { children: ReactNode }) {
  return (
    <ToolCardContext.Provider value={{ showHeader: false }}>
      {children}
    </ToolCardContext.Provider>
  )
}

export function ToolCard({
  icon: Icon,
  title,
  description,
  children,
  className,
}: {
  icon: LucideIcon
  title: string
  description: string
  children: ReactNode
  className?: string
}) {
  const { showHeader } = useContext(ToolCardContext)

  return (
    <section
      className={cn(
        'flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm',
        !showHeader && 'border-0 bg-transparent shadow-none',
        className,
      )}
    >
      {showHeader && (
        <header className="flex items-center gap-3 border-b bg-muted/30 px-5 py-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background">
            <Icon className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {description}
            </p>
          </div>
        </header>
      )}
      <div className={cn('flex flex-1 flex-col', showHeader ? 'p-5' : 'p-0')}>
        {children}
      </div>
    </section>
  )
}

export function ToolField({
  label,
  hint,
  children,
  className,
}: {
  label: string
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label className="text-xs font-medium text-muted-foreground">
          {label}
        </label>
        {hint && (
          <span className="text-[11px] text-muted-foreground/70">{hint}</span>
        )}
      </div>
      {children}
    </div>
  )
}

export function ToolButtonRow({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      {children}
    </div>
  )
}

export function ToolOutput({
  label,
  value,
  placeholder,
  rows = 4,
  mono = false,
  className,
}: {
  label: string
  value: string
  placeholder?: string
  rows?: number
  mono?: boolean
  className?: string
}) {
  return (
    <ToolField label={label} className={className}>
      <div className="relative">
        <textarea
          readOnly
          value={value}
          rows={rows}
          placeholder={placeholder}
          spellCheck={false}
          className={cn(
            'w-full resize-y rounded-lg border border-input bg-muted/40 px-3 py-2 pr-20 text-sm shadow-xs outline-none placeholder:text-muted-foreground/70',
            mono && 'font-mono text-xs',
          )}
        />
        <CopyButton
          value={value}
          disabled={!value}
          className="absolute top-2 right-2"
        />
      </div>
    </ToolField>
  )
}

export function CopyButton({
  value,
  disabled,
  className,
  label = '复制',
}: {
  value: string
  disabled?: boolean
  className?: string
  label?: string
}) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return

    const timer = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
    } catch {
      // 剪贴板不可用时保持原状。
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleCopy}
      disabled={disabled}
      aria-label={copied ? '已复制' : label}
      className={cn(
        'h-7 gap-1 bg-background/80 px-2 text-xs shadow-xs',
        className,
      )}
    >
      {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
      {copied ? '已复制' : label}
    </Button>
  )
}

export function ToolInput({
  value,
  onChange,
  placeholder,
  type = 'text',
  min,
  max,
  className,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  type?: string
  min?: string | number
  max?: string | number
  className?: string
}) {
  return (
    <Input
      type={type}
      value={value}
      min={min}
      max={max}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      className={className}
    />
  )
}

const toolTextareaClass = cn(
  'w-full resize-y rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30 min-h-24',
)

export function ToolTextarea(props: ComponentProps<'textarea'>) {
  return <textarea {...props} className={cn(toolTextareaClass, props.className)} />
}
