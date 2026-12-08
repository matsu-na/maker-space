import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  FileQuestion,
  FileText,
  LoaderCircle,
  TriangleAlert,
} from 'lucide-react'
import {
  isValidElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Link, useParams } from 'react-router'
import { docsMeta } from 'virtual:docs-meta'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'

type DocInfo = {
  id: string
  title: string
  path: string
  date: string | null
  load: () => Promise<string>
}

type TimelineGroup = {
  key: string
  label: string
  docs: DocInfo[]
}

type TocItem = {
  level: number
  text: string
  id: string
}

const DOCS_PREFIX = '/src/docs/'
const remarkPlugins = [remarkGfm]

const importedMarkdown = import.meta.glob<string>('/src/docs/**/*.md', {
  query: '?raw',
  import: 'default',
})

function relativeId(path: string) {
  return path.replace(DOCS_PREFIX, '').replace(/\.md$/, '')
}

function titleFromPath(path: string) {
  const segments = relativeId(path).split('/')
  return segments[segments.length - 1]
}

function detailPath(id: string) {
  return `/docs/${encodeURIComponent(id)}`
}

function stripFrontmatter(source: string) {
  return source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
}

function formatDate(date: string | null) {
  if (!date) return '未标注日期'
  const [year, month, day] = date.split('-')
  return `${year} 年 ${Number(month)} 月 ${Number(day)} 日`
}

function slugify(text: string) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[`*_~]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
}

function nodeText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(nodeText).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return nodeText(node.props.children)
  }
  return ''
}

function buildToc(source: string) {
  return source.split('\n').reduce<TocItem[]>((items, line) => {
    const match = /^(#{2,3})\s+(.+?)\s*$/.exec(line)
    if (!match) return items

    const text = match[2].replace(/[`*_~]/g, '')
    items.push({ level: match[1].length, text, id: slugify(text) })
    return items
  }, [])
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  const copied = document.execCommand('copy')
  textarea.remove()
  if (!copied) throw new Error('复制失败')
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const [copied, setCopied] = useState(false)
  const resetTimer = useRef<number | null>(null)
  const text = nodeText(children).replace(/\n$/, '')
  const language = isValidElement<{ className?: string }>(children)
    ? (/language-([\w-]+)/.exec(children.props.className ?? '')?.[1] ?? 'text')
    : 'text'

  useEffect(
    () => () => {
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current)
    },
    [],
  )

  const handleCopy = async () => {
    try {
      await copyText(text)
      setCopied(true)
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current)
      resetTimer.current = window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="group relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 flex h-9 items-center justify-between px-3 text-[10px] font-medium tracking-wider text-muted-foreground uppercase opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
        <span>{language}</span>
        <div className="pointer-events-auto">
          <Button
            type="button"
            size="sm"
            variant={copied ? 'default' : 'secondary'}
            onClick={handleCopy}
            aria-label={copied ? '已复制代码' : '复制代码'}
            className="h-6 gap-1 px-1.5 text-[10px]"
          >
            {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
            {copied ? '已复制' : '复制'}
          </Button>
        </div>
      </div>
      <pre>{children}</pre>
    </div>
  )
}

function Heading({
  level,
  children,
}: {
  level: 2 | 3
  children?: ReactNode
}) {
  const Tag = level === 2 ? 'h2' : 'h3'
  const id = slugify(nodeText(children))

  return (
    <Tag id={id} className="group scroll-mt-24">
      <span>{children}</span>
      <a href={`#${id}`} aria-label="链接到该标题" className="heading-hash ml-2">
        #
      </a>
    </Tag>
  )
}

const markdownComponents: Components = {
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
  h2: ({ children }) => <Heading level={2}>{children}</Heading>,
  h3: ({ children }) => <Heading level={3}>{children}</Heading>,
}

const docs: DocInfo[] = Object.entries(importedMarkdown)
  .map(([path, load]) => {
    const id = relativeId(path)
    return {
      id,
      title: titleFromPath(path),
      path,
      date: docsMeta[id]?.date ?? null,
      load,
    }
  })
  .sort((a, b) => {
    if (a.date && b.date && a.date !== b.date) {
      return b.date.localeCompare(a.date)
    }
    if (a.date && !b.date) return -1
    if (!a.date && b.date) return 1
    return a.title.localeCompare(b.title, 'zh-CN')
  })

const timelineGroups = docs.reduce<TimelineGroup[]>((groups, doc) => {
  const key = doc.date ?? 'undated'
  const last = groups[groups.length - 1]
  if (last && last.key === key) {
    last.docs.push(doc)
  } else {
    groups.push({ key, label: formatDate(doc.date), docs: [doc] })
  }
  return groups
}, [])

const docsById = new Map(docs.map((doc) => [doc.id, doc]))
const contentCache = new Map<string, Promise<string>>()

function loadDocContent(doc: DocInfo) {
  const cached = contentCache.get(doc.id)
  if (cached) return cached

  const pending = doc.load().catch((cause: unknown) => {
    contentCache.delete(doc.id)
    throw cause
  })
  contentCache.set(doc.id, pending)
  return pending
}

function DocNavLink({
  doc,
  label,
  direction,
}: {
  doc: DocInfo | null
  label: string
  direction: 'prev' | 'next'
}) {
  const Icon = direction === 'prev' ? ArrowLeft : ArrowRight
  const content = (
    <>
      <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        {direction === 'prev' && <Icon className="size-3" />}
        {label}
        {direction === 'next' && <Icon className="size-3" />}
      </span>
      <span className="mt-1 truncate font-medium">{doc?.title ?? '没有了'}</span>
    </>
  )
  const className = cn(
    'flex min-h-[76px] flex-col justify-center rounded-xl border px-4 py-3 text-sm transition-colors',
    direction === 'next' && 'sm:items-end sm:text-right',
    doc
      ? 'hover:border-[var(--doc-accent)] hover:bg-[var(--doc-accent-soft)]'
      : 'cursor-not-allowed opacity-40',
  )

  if (!doc) {
    return (
      <div className={className} aria-disabled="true">
        {content}
      </div>
    )
  }

  return (
    <Link to={detailPath(doc.id)} className={className}>
      {content}
    </Link>
  )
}

export function DocsPage() {
  const { docId } = useParams()
  const isListView = !docId
  const activeDoc = docId ? docsById.get(docId) : undefined

  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activeDoc) return

    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        setLoading(true)
        setError('')

        try {
          const raw = await loadDocContent(activeDoc)
          if (!cancelled) setContent(stripFrontmatter(raw))
        } catch (cause) {
          if (!cancelled) {
            setContent('')
            setError(`文档加载失败：${errorMessage(cause)}`)
          }
        } finally {
          if (!cancelled) setLoading(false)
        }
      })()
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [activeDoc])

  const displayError = activeDoc
    ? error
    : '找不到这篇文档，它可能已被移动或删除。'
  const displayLoading = Boolean(activeDoc) && loading
  const tocItems = content ? buildToc(content) : []

  const currentIndex = activeDoc
    ? docs.findIndex((doc) => doc.id === activeDoc.id)
    : -1
  const prevDoc = currentIndex > 0 ? docs[currentIndex - 1] : null
  const nextDoc =
    currentIndex >= 0 && currentIndex < docs.length - 1
      ? docs[currentIndex + 1]
      : null

  if (isListView) {
    return (
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">
              按时间线浏览文档，点击任意节点开始阅读。
            </p>
          </div>
          <Badge variant="outline" className="rounded-full px-3 py-1">
            {docs.length} 篇文档
          </Badge>
        </div>

        {timelineGroups.length > 0 ? (
          <div className="mt-8">
            {timelineGroups.map((group, index) => (
              <section
                key={group.key}
                className="relative pb-8 pl-7 last:pb-0"
              >
                {index < timelineGroups.length - 1 && (
                  <span className="absolute top-4 bottom-0 left-[5px] w-px bg-border" />
                )}
                <span className="absolute top-1.5 left-0 size-3 rounded-full border-2 border-background bg-[var(--doc-accent)]" />
                <h2 className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground/80 uppercase">
                  {group.label}
                </h2>
                <div className="mt-3 space-y-1">
                  {group.docs.map((doc) => (
                    <Link
                      key={doc.id}
                      to={detailPath(doc.id)}
                      className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-accent/60"
                    >
                      <FileText className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-[var(--doc-accent)]" />
                      <span className="min-w-0 flex-1 truncate font-medium">
                        {doc.title}
                      </span>
                      <span className="hidden truncate text-[11px] text-muted-foreground sm:block">
                        {doc.path.replace('/src/docs/', '')}
                      </span>
                      <ArrowRight className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="mt-6 flex min-h-[140px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">
            <FileQuestion className="size-5" />
            <p>还没有内置文档，请在 src/docs 目录中添加 .md 文件。</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1260px]">
      <div className="mb-8">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 gap-2 text-muted-foreground"
        >
          <Link to="/docs">
            <ArrowLeft className="size-3.5" />
            全部文档
          </Link>
        </Button>
      </div>

      <div
        className={cn(
          'grid justify-center gap-10',
          tocItems.length > 0 && content
            ? 'xl:grid-cols-[minmax(0,1000px)_minmax(0,220px)]'
            : 'xl:grid-cols-[minmax(0,1000px)]',
        )}
      >
        <div className="min-w-0">
          {displayLoading ? (
            <div className="flex min-h-[40vh] items-center justify-center">
              <LoaderCircle className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : displayError ? (
            <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
              <TriangleAlert className="size-5 text-destructive" />
              <p>{displayError}</p>
            </div>
          ) : content ? (
            <article className="markdown-body">
              <Markdown
                remarkPlugins={remarkPlugins}
                components={markdownComponents}
              >
                {content}
              </Markdown>

              <nav className="mt-14 grid gap-3 border-t pt-6 sm:grid-cols-2">
                <DocNavLink doc={prevDoc} label="上一篇" direction="prev" />
                <DocNavLink doc={nextDoc} label="下一篇" direction="next" />
              </nav>
            </article>
          ) : (
            <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
              <FileQuestion className="size-5" />
              <p>这篇文档还没有内容。</p>
            </div>
          )}
        </div>

        {tocItems.length > 0 && content && (
          <aside className="hidden xl:block">
            <div className="sticky top-8">
              <p className="mb-3 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground/80 uppercase">
                本页内容
              </p>
              <nav className="doc-toc space-y-2 border-l pl-4">
                {tocItems.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={cn(
                      'block text-xs leading-relaxed text-muted-foreground transition-colors hover:text-[var(--doc-accent)]',
                      item.level === 3 && 'pl-3',
                    )}
                  >
                    {item.text}
                  </a>
                ))}
              </nav>
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}
