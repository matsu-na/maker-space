import { Dices, Fingerprint, Palette } from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  CopyButton,
  ToolButtonRow,
  ToolCard,
  ToolField,
  ToolOutput,
} from '@/components/tools/tool-card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

function randomInt(max: number) {
  const array = new Uint32Array(1)
  crypto.getRandomValues(array)
  return array[0] % max
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

const charsetGroups = {
  lower: 'abcdefghijkmnopqrstuvwxyz',
  upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
  digits: '23456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.<>?',
}

type CharsetKey = keyof typeof charsetGroups

export function PasswordTool() {
  const [length, setLength] = useState(16)
  const [enabled, setEnabled] = useState<Record<CharsetKey, boolean>>({
    lower: true,
    upper: true,
    digits: true,
    symbols: false,
  })
  const [password, setPassword] = useState('')

  const labels: { key: CharsetKey; label: string }[] = [
    { key: 'lower', label: '小写字母' },
    { key: 'upper', label: '大写字母' },
    { key: 'digits', label: '数字' },
    { key: 'symbols', label: '符号' },
  ]

  const generate = () => {
    const activeKeys = (Object.keys(enabled) as CharsetKey[]).filter(
      (key) => enabled[key],
    )

    if (activeKeys.length === 0) {
      setPassword('')
      return
    }

    const pool = activeKeys.map((key) => charsetGroups[key]).join('')
    const chars = activeKeys.map((key) => {
      const group = charsetGroups[key]
      return group[randomInt(group.length)]
    })

    while (chars.length < length) {
      chars.push(pool[randomInt(pool.length)])
    }

    setPassword(shuffle(chars).slice(0, length).join(''))
  }

  const strength = useMemo(() => {
    const count = (Object.values(enabled).filter(Boolean).length)
    const score = count + (length >= 16 ? 2 : length >= 12 ? 1 : 0)
    if (score >= 5) return { label: '强', className: 'text-foreground' }
    if (score >= 3) return { label: '中', className: 'text-muted-foreground' }
    return { label: '弱', className: 'text-muted-foreground/70' }
  }, [enabled, length])

  return (
    <ToolCard
      icon={Dices}
      title="随机密码"
      description="使用加密安全随机数生成"
    >
      <ToolField label="长度" hint={`${length} 位`}>
        <input
          type="range"
          min={8}
          max={64}
          value={length}
          onChange={(event) => setLength(Number(event.target.value))}
          className="w-full accent-foreground"
        />
      </ToolField>
      <ToolField label="包含字符" className="mt-4">
        <ToolButtonRow>
          {labels.map((item) => (
            <Button
              key={item.key}
              type="button"
              size="sm"
              variant={enabled[item.key] ? 'default' : 'outline'}
              onClick={() =>
                setEnabled((current) => ({
                  ...current,
                  [item.key]: !current[item.key],
                }))
              }
            >
              {item.label}
            </Button>
          ))}
        </ToolButtonRow>
      </ToolField>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" onClick={generate}>
          生成密码
        </Button>
        {password && <CopyButton value={password} />}
        <span className={cn('ml-auto text-xs font-medium', strength.className)}>
          强度：{strength.label}
        </span>
      </div>
      <div className="mt-3 flex min-h-14 items-center rounded-lg border bg-muted/40 px-3">
        <p className="w-full break-all font-mono text-sm">
          {password || (
            <span className="text-xs text-muted-foreground/70">尚未生成</span>
          )}
        </p>
      </div>
    </ToolCard>
  )
}

export function UuidTool() {
  const [count, setCount] = useState(5)
  const [values, setValues] = useState<string[]>([])

  const generate = () => {
    const list = Array.from({ length: Math.min(Math.max(count, 1), 100) }, () =>
      crypto.randomUUID(),
    )
    setValues(list)
  }

  const text = values.join('\n')

  return (
    <ToolCard
      icon={Fingerprint}
      title="UUID 生成"
      description="批量生成 UUID v4"
    >
      <ToolField label="生成数量">
        <ToolButtonRow>
          {[1, 5, 10, 20].map((item) => (
            <Button
              key={item}
              type="button"
              size="sm"
              variant={count === item ? 'default' : 'outline'}
              onClick={() => setCount(item)}
            >
              {item} 个
            </Button>
          ))}
          <Button type="button" size="sm" onClick={generate}>
            生成
          </Button>
        </ToolButtonRow>
      </ToolField>
      <ToolOutput
        label="结果"
        value={text}
        rows={5}
        mono
        className="mt-4"
      />
    </ToolCard>
  )
}

function hexToRgb(hex: string): [number, number, number] | null {
  const value = hex.trim().replace(/^#/, '')
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return null
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ]
}

function rgbToHex(r: number, g: number, b: number) {
  return `#${[r, g, b]
    .map((value) => Math.min(255, Math.max(0, value)).toString(16).padStart(2, '0'))
    .join('')}`
}

function normalizeHex(value: string) {
  const raw = value.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw.split('').map((char) => char + char).join('')}`
  }
  return `#${raw}`
}

export function ColorTool() {
  const [hex, setHex] = useState('#171717')

  const rgb = useMemo(() => hexToRgb(hex), [hex])
  const rgbText = rgb ? `${rgb[0]}, ${rgb[1]}, ${rgb[2]}` : '—'

  return (
    <ToolCard
      icon={Palette}
      title="颜色转换"
      description="HEX 与 RGB 互转"
    >
      <div className="flex items-center gap-3">
        <input
          type="color"
          value={rgb ? rgbToHex(...rgb) : '#000000'}
          onChange={(event) => setHex(event.target.value)}
          className="size-14 cursor-pointer rounded-lg border bg-transparent p-1"
          aria-label="选择颜色"
        />
        <div className="min-w-0 flex-1">
          <ToolField label="HEX">
            <input
              value={hex}
              onChange={(event) => setHex(normalizeHex(event.target.value))}
              placeholder="#171717"
              className="w-full rounded-lg border border-input bg-transparent px-3 py-2 font-mono text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
            />
          </ToolField>
        </div>
      </div>
      <ToolField label="RGB" className="mt-4">
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-lg border bg-muted/40 px-3 py-2 font-mono text-sm">
            {rgbText}
          </code>
          <CopyButton value={rgbText} disabled={!rgb} />
        </div>
      </ToolField>
      {!rgb && hex && (
        <p className="mt-2 text-xs text-destructive">请输入 6 位十六进制颜色</p>
      )}
    </ToolCard>
  )
}
