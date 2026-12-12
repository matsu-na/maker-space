import { motion } from 'motion/react'
import {
  Check,
  Copy,
  GripVertical,
  HardDrive,
  Plus,
  Search,
  Table2,
  Trash2,
  Type,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  loadMemoTable,
  makeMemoId,
  saveMemoTable,
  tableToTsv,
  type MemoTable,
} from '@/lib/memo'
import { cn } from '@/lib/utils'

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('zh-CN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export function MemoPage() {
  const [table, setTable] = useState<MemoTable>(loadMemoTable)
  const [query, setQuery] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])

  const commit = (next: MemoTable) => {
    const updated = { ...next, updatedAt: new Date().toISOString() }
    setTable(updated)
    saveMemoTable(updated)
  }

  const addRow = () => {
    commit({
      ...table,
      rows: [
        ...table.rows,
        { id: makeMemoId(), cells: table.columns.map(() => '') },
      ],
    })
  }

  const addColumn = () => {
    commit({
      ...table,
      columns: [
        ...table.columns,
        { id: makeMemoId(), title: `字段 ${table.columns.length + 1}` },
      ],
      rows: table.rows.map((row) => ({ ...row, cells: [...row.cells, ''] })),
    })
  }

  const removeRow = (rowId: string) => {
    commit({ ...table, rows: table.rows.filter((row) => row.id !== rowId) })
  }

  const removeColumn = (index: number) => {
    const name = table.columns[index].title || '未命名字段'
    if (!window.confirm(`确定删除字段「${name}」吗？此操作无法撤销。`)) return
    commit({
      ...table,
      columns: table.columns.filter((_, i) => i !== index),
      rows: table.rows.map((row) => ({
        ...row,
        cells: row.cells.filter((_, i) => i !== index),
      })),
    })
  }

  const updateTitle = (index: number, value: string) => {
    commit({
      ...table,
      columns: table.columns.map((column, i) =>
        i === index ? { ...column, title: value } : column,
      ),
    })
  }

  const updateCell = (rowId: string, colIndex: number, value: string) => {
    commit({
      ...table,
      rows: table.rows.map((row) =>
        row.id === rowId
          ? {
              ...row,
              cells: row.cells.map((cell, i) => (i === colIndex ? value : cell)),
            }
          : row,
      ),
    })
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tableToTsv(table))
      setCopied(true)
    } catch {
      // 剪贴板不可用时保持原状。
    }
  }

  const visibleRows = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return table.rows
    return table.rows.filter((row) =>
      row.cells.some((cell) => cell.toLowerCase().includes(term)),
    )
  }, [table.rows, query])

  const hasContent =
    table.columns.some((column) => column.title.trim()) ||
    table.rows.some((row) => row.cells.some((cell) => cell.trim()))

  const colCount = table.columns.length + 2

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="pb-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge
            variant="outline"
            className="mb-3 bg-background/50 text-muted-foreground"
          >
            <Table2 />
            备忘录
          </Badge>
          <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
            表格备忘录
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            像在线表格一样记录：单击单元格即可编辑，可自由增删行列，数据只保存在当前浏览器。
          </p>
        </div>
        <Badge variant="outline" className="rounded-full px-3 py-1">
          {table.rows.length} 条记录
        </Badge>
      </div>

      <Card className="mt-8 gap-0 overflow-hidden py-0">
        <div className="flex flex-wrap items-center gap-1 border-b px-2 py-2">
          <span className="flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1.5 text-xs font-medium">
            <Table2 className="size-3.5" />
            表格视图
          </span>
          <span className="mx-1 h-4 w-px bg-border" />
          <Button type="button" size="sm" variant="ghost" onClick={addColumn}>
            <Plus />
            字段
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={addRow}>
            <Plus />
            记录
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={handleCopy}
            disabled={!hasContent}
          >
            {copied ? <Check className="text-emerald-600" /> : <Copy />}
            {copied ? '已复制' : '复制'}
          </Button>

          <div className="relative ml-auto w-full sm:w-52">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索记录…"
              aria-label="搜索备忘录内容"
              className="h-8 pl-9 pr-8 text-xs"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="清空搜索"
                className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {table.columns.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center p-6 text-center">
            <span className="flex size-12 items-center justify-center rounded-xl border bg-muted/40 text-muted-foreground">
              <Table2 className="size-5" />
            </span>
            <p className="mt-4 text-sm font-medium">还没有字段</p>
            <p className="mt-1.5 max-w-sm text-xs leading-5 text-muted-foreground">
              点击「字段」创建第一列，再添加记录开始填写。
            </p>
            <Button type="button" size="sm" variant="outline" onClick={addColumn} className="mt-4">
              <Plus />
              添加字段
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="bg-muted/40">
                  <th className="w-11 border-r border-b px-2 py-0 text-center text-[11px] font-normal text-muted-foreground">
                    #
                  </th>
                  {table.columns.map((column, index) => (
                    <th
                      key={column.id}
                      className="group min-w-[180px] border-r border-b px-3 py-0 text-left"
                    >
                      <div className="flex h-10 items-center gap-1.5">
                        <Type className="size-3.5 shrink-0 text-muted-foreground" />
                        <input
                          value={column.title}
                          onChange={(event) => updateTitle(index, event.target.value)}
                          placeholder={`字段 ${index + 1}`}
                          aria-label={`第 ${index + 1} 个字段名`}
                          className="min-w-0 flex-1 bg-transparent text-xs font-medium outline-none placeholder:text-muted-foreground/60"
                        />
                        <button
                          type="button"
                          onClick={() => removeColumn(index)}
                          title="删除该字段"
                          aria-label={`删除第 ${index + 1} 个字段`}
                          className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground/50 opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    </th>
                  ))}
                  <th className="w-11 border-b text-center">
                    <button
                      type="button"
                      onClick={addColumn}
                      title="添加字段"
                      aria-label="添加字段"
                      className="mx-auto flex size-8 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <Plus className="size-4" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => {
                  const displayIndex =
                    table.rows.findIndex((item) => item.id === row.id) + 1
                  return (
                    <tr key={row.id} className="group hover:bg-muted/25">
                      <td className="w-11 border-r border-b px-1 text-center">
                        <span className="block py-2.5 text-[11px] tabular-nums text-muted-foreground group-hover:hidden">
                          {displayIndex}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeRow(row.id)}
                          title="删除该记录"
                          aria-label={`删除第 ${displayIndex} 条记录`}
                          className="mx-auto hidden size-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive group-hover:flex"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </td>
                      {table.columns.map((column, colIndex) => (
                        <td
                          key={column.id}
                          className="border-r border-b p-0 align-middle"
                        >
                          <input
                            value={row.cells[colIndex] ?? ''}
                            onChange={(event) =>
                              updateCell(row.id, colIndex, event.target.value)
                            }
                            placeholder={colIndex === 0 ? '输入内容…' : ''}
                            aria-label={`第 ${displayIndex} 行 ${column.title || `字段 ${colIndex + 1}`}`}
                            className={cn(
                              'h-10 w-full bg-transparent px-3 text-xs outline-none transition-shadow',
                              'placeholder:text-muted-foreground/50',
                              colIndex === 0 && 'font-medium text-foreground',
                              'focus:shadow-[inset_0_0_0_2px_var(--ring)] focus:bg-background/60',
                            )}
                          />
                        </td>
                      ))}
                      <td className="border-b" />
                    </tr>
                  )
                })}
                {visibleRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={colCount}
                      className="border-b p-10 text-center text-xs text-muted-foreground"
                    >
                      {query ? '没有匹配的记录' : '暂无记录，点击下方新增一条。'}
                    </td>
                  </tr>
                ) : null}
                {!query ? (
                  <tr>
                    <td colSpan={colCount} className="p-0">
                      <button
                        type="button"
                        onClick={addRow}
                        className="flex h-10 w-full items-center gap-1.5 px-4 text-xs text-muted-foreground transition-colors hover:bg-muted/30 hover:text-foreground"
                      >
                        <Plus className="size-3.5" />
                        新增记录
                      </button>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t px-4 py-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <GripVertical className="size-3.5" />
            单击单元格编辑，改动自动保存
          </span>
          <span>更新于 {formatDate(table.updatedAt)}</span>
        </div>
      </Card>

      <div className="mt-4 flex items-start gap-2 rounded-lg border border-dashed bg-muted/20 px-3 py-2.5 text-[11px] leading-5 text-muted-foreground">
        <HardDrive className="mt-0.5 size-3.5 shrink-0" />
        数据保存在浏览器 localStorage 中；「复制」会导出为制表符分隔文本，可直接粘贴到 Excel。
      </div>
    </motion.div>
  )
}
