import { Braces, Clock3, Link2, LockKeyhole } from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  CopyButton,
  ToolButtonRow,
  ToolCard,
  ToolField,
  ToolOutput,
  ToolTextarea,
} from '@/components/tools/tool-card'
import { Button } from '@/components/ui/button'

export function Base64Tool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [input, setInput] = useState('')

  const { output, error } = useMemo(() => {
    if (!input) return { output: '', error: '' }

    try {
      if (mode === 'encode') {
        const bytes = new TextEncoder().encode(input)
        let binary = ''
        bytes.forEach((byte) => {
          binary += String.fromCharCode(byte)
        })
        return { output: window.btoa(binary), error: '' }
      }

      const binary = window.atob(input.trim())
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
      return { output: new TextDecoder().decode(bytes), error: '' }
    } catch {
      return { output: '', error: '输入内容不是有效的 Base64 编码' }
    }
  }, [input, mode])

  return (
    <ToolCard
      icon={LockKeyhole}
      title="Base64 编解码"
      description="支持中文等 UTF-8 字符"
    >
      <ToolButtonRow>
        <Button
          type="button"
          size="sm"
          variant={mode === 'encode' ? 'default' : 'outline'}
          onClick={() => setMode('encode')}
        >
          编码
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === 'decode' ? 'default' : 'outline'}
          onClick={() => setMode('decode')}
        >
          解码
        </Button>
      </ToolButtonRow>
      <ToolTextarea
        value={input}
        onChange={(event) => setInput(event.target.value)}
        rows={5}
        placeholder={mode === 'encode' ? '输入要编码的文本…' : '粘贴 Base64 字符串…'}
        className="mt-4"
      />
      {error ? (
        <p className="mt-4 text-xs text-destructive">{error}</p>
      ) : (
        <ToolOutput
          label={mode === 'encode' ? '编码结果' : '解码结果'}
          value={output}
          rows={5}
          mono
          className="mt-4"
        />
      )}
    </ToolCard>
  )
}

export function UrlTool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [input, setInput] = useState('')

  const { output, error } = useMemo(() => {
    if (!input) return { output: '', error: '' }

    try {
      return {
        output: mode === 'encode' ? encodeURIComponent(input) : decodeURIComponent(input),
        error: '',
      }
    } catch {
      return { output: '', error: '输入包含无效的百分号编码' }
    }
  }, [input, mode])

  return (
    <ToolCard
      icon={Link2}
      title="URL 编解码"
      description="encodeURIComponent / decodeURIComponent"
    >
      <ToolButtonRow>
        <Button
          type="button"
          size="sm"
          variant={mode === 'encode' ? 'default' : 'outline'}
          onClick={() => setMode('encode')}
        >
          编码
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === 'decode' ? 'default' : 'outline'}
          onClick={() => setMode('decode')}
        >
          解码
        </Button>
      </ToolButtonRow>
      <ToolTextarea
        value={input}
        onChange={(event) => setInput(event.target.value)}
        rows={5}
        placeholder={mode === 'encode' ? '输入要编码的链接或文本…' : '粘贴编码后的内容…'}
        className="mt-4"
      />
      {error ? (
        <p className="mt-4 text-xs text-destructive">{error}</p>
      ) : (
        <ToolOutput
          label={mode === 'encode' ? '编码结果' : '解码结果'}
          value={output}
          rows={5}
          mono
          className="mt-4"
        />
      )}
    </ToolCard>
  )
}

export function JsonTool() {
  const [input, setInput] = useState('')
  const [indent, setIndent] = useState<2 | 4>(2)

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' }

    try {
      const parsed = JSON.parse(input)
      return { output: JSON.stringify(parsed, null, indent), error: '' }
    } catch (reason) {
      return {
        output: '',
        error: reason instanceof Error ? reason.message : 'JSON 格式无效',
      }
    }
  }, [input, indent])

  const compact = () => {
    try {
      setInput(JSON.stringify(JSON.parse(input)))
    } catch {
      // 无效输入保持原状。
    }
  }

  return (
    <ToolCard
      icon={Braces}
      title="JSON 格式化"
      description="校验、缩进与压缩"
    >
      <ToolTextarea
        value={input}
        onChange={(event) => setInput(event.target.value)}
        rows={5}
        placeholder="粘贴 JSON 内容…"
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <ToolButtonRow>
          <Button
            type="button"
            size="sm"
            variant={indent === 2 ? 'default' : 'outline'}
            onClick={() => setIndent(2)}
          >
            2 空格
          </Button>
          <Button
            type="button"
            size="sm"
            variant={indent === 4 ? 'default' : 'outline'}
            onClick={() => setIndent(4)}
          >
            4 空格
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={compact}>
            压缩
          </Button>
        </ToolButtonRow>
        {!error && output && <CopyButton value={output} />}
      </div>
      {error ? (
        <p className="mt-3 text-xs text-destructive">解析失败：{error}</p>
      ) : (
        <ToolOutput label="格式化结果" value={output} rows={6} mono className="mt-4" />
      )}
    </ToolCard>
  )
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function formatDate(date: Date) {
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  )
}

export function TimestampTool() {
  const [now, setNow] = useState(() => Date.now())
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'stamp' | 'date'>('stamp')

  const result = useMemo(() => {
    if (mode === 'stamp') {
      const value = input.trim() ? Number(input.trim()) : NaN
      if (!Number.isFinite(value)) return ''
      const date = new Date(value < 1e11 ? value * 1000 : value)
      if (Number.isNaN(date.getTime())) return ''
      return `${formatDate(date)}  (UTC ${date.toISOString().replace('T', ' ').slice(0, 19)})`
    }

    if (!input.trim()) return ''
    const date = new Date(input.trim().replace('T', ' '))
    if (Number.isNaN(date.getTime())) return ''
    return `秒：${Math.floor(date.getTime() / 1000)}   毫秒：${date.getTime()}`
  }, [input, mode])

  return (
    <ToolCard
      icon={Clock3}
      title="时间戳转换"
      description="时间戳与日期时间互转"
    >
      <div className="rounded-lg border border-dashed bg-background/40 px-3 py-2 text-xs text-muted-foreground">
        当前时间戳：
        <span className="ml-1 font-mono text-foreground">{now}</span>
      </div>
      <ToolButtonRow className="mt-3">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setNow(Date.now())}
        >
          刷新当前
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === 'stamp' ? 'default' : 'outline'}
          onClick={() => {
            setMode('stamp')
            setInput('')
          }}
        >
          时间戳 → 日期
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === 'date' ? 'default' : 'outline'}
          onClick={() => {
            setMode('date')
            setInput('')
          }}
        >
          日期 → 时间戳
        </Button>
      </ToolButtonRow>
      <ToolField
        label={mode === 'stamp' ? '时间戳（秒或毫秒）' : '日期时间'}
        className="mt-4"
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={mode === 'stamp' ? '例如：1700000000' : '例如：2026-12-02 16:00:00'}
          className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
        />
      </ToolField>
      <ToolOutput label="转换结果" value={result} rows={2} mono className="mt-4" />
    </ToolCard>
  )
}

const hashAlgorithms = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const

export function HashTool() {
  const [input, setInput] = useState('')
  const [algorithm, setAlgorithm] = useState<(typeof hashAlgorithms)[number]>('SHA-256')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')

  const run = async () => {
    setError('')
    setOutput('')

    if (!globalThis.crypto?.subtle) {
      setError('当前环境不支持 Web Crypto（需 HTTPS 或 localhost）')
      return
    }

    try {
      const data = new TextEncoder().encode(input)
      const digest = await crypto.subtle.digest(algorithm, data)
      const hex = Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('')
      setOutput(hex)
    } catch {
      setError('哈希计算失败')
    }
  }

  return (
    <ToolCard
      icon={LockKeyhole}
      title="哈希计算"
      description="SHA-1 / SHA-256 / SHA-384 / SHA-512"
    >
      <ToolField label="算法">
        <ToolButtonRow>
          {hashAlgorithms.map((item) => (
            <Button
              key={item}
              type="button"
              size="sm"
              variant={algorithm === item ? 'default' : 'outline'}
              onClick={() => setAlgorithm(item)}
            >
              {item}
            </Button>
          ))}
        </ToolButtonRow>
      </ToolField>
      <ToolTextarea
        value={input}
        onChange={(event) => setInput(event.target.value)}
        rows={3}
        placeholder="输入要计算哈希的文本…"
        className="mt-4"
      />
      <div className="mt-3">
        <Button type="button" size="sm" onClick={run} disabled={!input}>
          计算
        </Button>
      </div>
      {error ? (
        <p className="mt-3 text-xs text-destructive">{error}</p>
      ) : (
        <ToolOutput label="摘要" value={output} rows={2} mono className="mt-4" />
      )}
    </ToolCard>
  )
}
