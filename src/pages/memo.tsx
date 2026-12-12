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
import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Input } from '@/components/ui/input'
import {
  DEFAULT_COLUMN_WIDTH,
  DEFAULT_ROW_HEIGHT,
  MAX_COLUMN_WIDTH,
  MAX_ROW_HEIGHT,
  MIN_COLUMN_WIDTH,
  MIN_ROW_HEIGHT,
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
  const [copiedRowId, setCopiedRowId] = useState<string | null>(null)
  const [copiedCellId, setCopiedCellId] = useState<string | null>(null)
  const [editingCell, setEditingCell] = useState<string | null>(null)
  const [pendingDeleteColumn, setPendingDeleteColumn] = useState<number | null>(
    null,
  )
  const resizingRef = useRef<{
    index: number
    startX: number
    startWidth: number
  } | null>(null)
  const rowResizingRef = useRef<{
    rowId: string
    startY: number
    startHeight: number
  } | null>(null)
  const tableRef = useRef(table)
  useEffect(() => {
    tableRef.current = table
  }, [table])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])

  useEffect(() => {
    if (!copiedRowId) return
    const timer = window.setTimeout(() => setCopiedRowId(null), 1600)
    return () => window.clearTimeout(timer)
  }, [copiedRowId])

  useEffect(() => {
    if (!copiedCellId) return
    const timer = window.setTimeout(() => setCopiedCellId(null), 1600)
    return () => window.clearTimeout(timer)
  }, [copiedCellId])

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
        {
          id: makeMemoId(),
          cells: table.columns.map(() => ''),
          height: DEFAULT_ROW_HEIGHT,
        },
      ],
    })
  }

  const addColumn = () => {
    commit({
      ...table,
      columns: [
        ...table.columns,
        {
          id: makeMemoId(),
          title: `字段 ${table.columns.length + 1}`,
          width: DEFAULT_COLUMN_WIDTH,
        },
      ],
      rows: table.rows.map((row) => ({ ...row, cells: [...row.cells, ''] })),
    })
  }

  const removeRow = (rowId: string) => {
    commit({ ...table, rows: table.rows.filter((row) => row.id !== rowId) })
  }

  const requestRemoveColumn = (index: number) => {
    setPendingDeleteColumn(index)
  }

  const confirmRemoveColumn = () => {
    if (pendingDeleteColumn === null) return
    const index = pendingDeleteColumn
    commit({
      ...table,
      columns: table.columns.filter((_, i) => i !== index),
      rows: table.rows.map((row) => ({
        ...row,
        cells: row.cells.filter((_, i) => i !== index),
      })),
    })
    setPendingDeleteColumn(null)
  }

  const deletingColumnName =
    pendingDeleteColumn === null
      ? ''
      : table.columns[pendingDeleteColumn]?.title || '未命名字段'

  const updateTitle = (index: number, value: string) => {
    commit({
      ...table,
      columns: table.columns.map((column, i) =>
        i === index ? { ...column, title: value } : column,
      ),
    })
  }

  const startResize = (
    event: ReactPointerEvent<HTMLDivElement>,
    index: number,
  ) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    resizingRef.current = {
      index,
      startX: event.clientX,
      startWidth: table.columns[index].width ?? DEFAULT_COLUMN_WIDTH,
    }
  }

  const moveResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    const resizing = resizingRef.current
    if (!resizing) return
    const delta = event.clientX - resizing.startX
    const width = Math.min(
      MAX_COLUMN_WIDTH,
      Math.max(MIN_COLUMN_WIDTH, resizing.startWidth + delta),
    )
    const next = {
      ...tableRef.current,
      columns: tableRef.current.columns.map((column, i) =>
        i === resizing.index ? { ...column, width } : column,
      ),
    }
    tableRef.current = next
    setTable(next)
  }

  const endResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!resizingRef.current) return
    event.currentTarget.releasePointerCapture(event.pointerId)
    resizingRef.current = null
    saveMemoTable(tableRef.current)
  }

  const startRowResize = (
    event: ReactPointerEvent<HTMLDivElement>,
    rowId: string,
  ) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const row = tableRef.current.rows.find((item) => item.id === rowId)
    rowResizingRef.current = {
      rowId,
      startY: event.clientY,
      startHeight: row?.height ?? DEFAULT_ROW_HEIGHT,
    }
  }

  const moveRowResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    const resizing = rowResizingRef.current
    if (!resizing) return
    const delta = event.clientY - resizing.startY
    const height = Math.min(
      MAX_ROW_HEIGHT,
      Math.max(MIN_ROW_HEIGHT, resizing.startHeight + delta),
    )
    const next = {
      ...tableRef.current,
      rows: tableRef.current.rows.map((row) =>
        row.id === resizing.rowId ? { ...row, height } : row,
      ),
    }
    tableRef.current = next
    setTable(next)
  }

  const endRowResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!rowResizingRef.current) return
    event.currentTarget.releasePointerCapture(event.pointerId)
    rowResizingRef.current = null
    saveMemoTable(tableRef.current)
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

  const copyRow = async (rowId: string) => {
    const row = table.rows.find((item) => item.id === rowId)
    if (!row) return
    try {
      await navigator.clipboard.writeText(row.cells.join('\t'))
      setCopiedRowId(rowId)
    } catch {
      // 剪贴板不可用时保持原状。
    }
  }

  const copyCell = async (rowId: string, colIndex: number) => {
    const row = table.rows.find((item) => item.id === rowId)
    const value = row?.cells[colIndex] ?? ''
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setCopiedCellId(`${rowId}:${colIndex}`)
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
      <Card className="gap-0 overflow-hidden py-0">
        <div className="flex flex-wrap items-center gap-1 border-b px-2 py-2">
          <span className="flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1.5 text-xs font-medium">
            <Table2 className="size-3.5" />
            表格视图
            <span className="ml-1 font-normal text-muted-foreground">
              {table.rows.length} 条记录
            </span>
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
            <table className="w-full table-fixed border-collapse text-sm" style={{ minWidth: Math.max(720, 56 + table.columns.reduce((sum, column) => sum + (column.width ?? DEFAULT_COLUMN_WIDTH), 0) + 44) }}>
              <colgroup>
                <col className="w-14" />
                {table.columns.map((column) => (
                  <col key={column.id} style={{ width: column.width ?? DEFAULT_COLUMN_WIDTH }} />
                ))}
                <col className="w-11" />
              </colgroup>
              <thead>
                <tr className="bg-muted/40">
                  <th className="border-r border-b px-2 py-0 text-center text-[11px] font-normal text-muted-foreground">
                    #
                  </th>
                  {table.columns.map((column, index) => (
                    <th
                      key={column.id}
                      className="group relative border-r border-b px-3 py-0 text-left"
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
                          onClick={() => requestRemoveColumn(index)}
                          title="删除该字段"
                          aria-label={`删除第 ${index + 1} 个字段`}
                          className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground/50 opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                      <div
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={`调整第 ${index + 1} 个字段列宽`}
                        title="拖拽调整列宽"
                        onPointerDown={(event) => startResize(event, index)}
                        onPointerMove={moveResize}
                        onPointerUp={endResize}
                        className="absolute top-0 -right-1 z-10 h-full w-2 cursor-col-resize touch-none select-none after:absolute after:top-1/2 after:left-1/2 after:h-5 after:w-0.5 after:-translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:bg-transparent after:transition-colors hover:after:bg-primary/60"
                      />
                    </th>
                  ))}
                  <th className="border-b text-center">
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
                  const rowHeight = row.height ?? DEFAULT_ROW_HEIGHT
                  const visibleLines = Math.max(
                    1,
                    Math.floor((rowHeight - 12) / 18),
                  )
                  return (
                    <tr
                      key={row.id}
                      className="group hover:bg-muted/25"
                      style={{ height: rowHeight }}
                    >
                      <td className="relative border-r border-b px-1 text-center align-middle">
                        <div className="flex h-full items-center justify-center">
                          <span className="text-[11px] tabular-nums text-muted-foreground group-hover:hidden">
                            {displayIndex}
                          </span>
                          <div className="hidden items-center justify-center gap-0.5 group-hover:flex">
                            <button
                              type="button"
                              onClick={() => copyRow(row.id)}
                              title="复制该记录"
                              aria-label={`复制第 ${displayIndex} 条记录`}
                              className="flex size-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                              {copiedRowId === row.id ? (
                                <Check className="size-3 text-emerald-600" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeRow(row.id)}
                              title="删除该记录"
                              aria-label={`删除第 ${displayIndex} 条记录`}
                              className="flex size-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          </div>
                        </div>
                        <div
                          role="separator"
                          aria-orientation="horizontal"
                          aria-label={`调整第 ${displayIndex} 条记录的行高`}
                          title="拖拽调整行高"
                          onPointerDown={(event) =>
                            startRowResize(event, row.id)
                          }
                          onPointerMove={moveRowResize}
                          onPointerUp={endRowResize}
                          className="absolute inset-x-0 bottom-0 z-10 h-1.5 cursor-row-resize touch-none select-none after:absolute after:inset-x-1 after:top-1/2 after:h-0.5 after:-translate-y-1/2 after:rounded-full after:bg-transparent after:transition-colors hover:after:bg-primary/60"
                        />
                      </td>
                      {table.columns.map((column, colIndex) => {
                        const cellValue = row.cells[colIndex] ?? ''
                        const cellKey = `${row.id}:${colIndex}`
                        const cellCopied = copiedCellId === cellKey
                        const isEditing = editingCell === cellKey
                        const label = `第 ${displayIndex} 行 ${column.title || `字段 ${colIndex + 1}`}`
                        return (
                          <td
                            key={column.id}
                            className="group/cell relative border-r border-b p-0 align-middle"
                          >
                            {isEditing ? (
                              <textarea
                                autoFocus
                                value={cellValue}
                                onChange={(event) =>
                                  updateCell(row.id, colIndex, event.target.value)
                                }
                                onBlur={() => setEditingCell(null)}
                                onKeyDown={(event) => {
                                  if (event.key === 'Escape') {
                                    event.currentTarget.blur()
                                  }
                                }}
                                aria-label={label}
                                className={cn(
                                  'absolute inset-0 z-[1] h-full w-full resize-none bg-background px-3 py-1.5 pr-8 text-xs leading-[18px] outline-none',
                                  'shadow-[inset_0_0_0_2px_var(--ring)]',
                                  colIndex === 0 && 'font-medium text-foreground',
                                )}
                              />
                            ) : (
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() => setEditingCell(cellKey)}
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault()
                                    setEditingCell(cellKey)
                                  }
                                }}
                                aria-label={label}
                                className={cn(
                                  'flex h-full w-full cursor-text items-start overflow-hidden px-3 py-1.5 pr-8 text-xs leading-[18px] outline-none',
                                  colIndex === 0 && 'font-medium text-foreground',
                                )}
                              >
                                <span
                                  className={cn(
                                    'min-w-0 whitespace-pre-wrap break-words',
                                    !cellValue &&
                                      colIndex === 0 &&
                                      'text-muted-foreground/50',
                                  )}
                                  style={{
                                    display: '-webkit-box',
                                    WebkitBoxOrient: 'vertical',
                                    WebkitLineClamp: visibleLines,
                                    overflow: 'hidden',
                                  }}
                                >
                                  {cellValue ||
                                    (colIndex === 0 ? '输入内容…' : '')}
                                </span>
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => copyCell(row.id, colIndex)}
                              disabled={!cellValue}
                              title="复制单元格内容"
                              aria-label={`复制第 ${displayIndex} 行 ${column.title || `字段 ${colIndex + 1}`} 的内容`}
                              className="absolute top-1/2 right-1 z-[2] flex size-5 -translate-y-1/2 items-center justify-center rounded bg-background/90 text-muted-foreground opacity-0 shadow-xs transition-opacity hover:text-foreground disabled:cursor-default group-hover/cell:opacity-100 group-focus-within/cell:opacity-100 focus-visible:opacity-100"
                            >
                              {cellCopied ? (
                                <Check className="size-3 text-emerald-600" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                            </button>
                          </td>
                        )
                      })}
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
            单击单元格编辑，内容超出自动省略；拖拽行号底边调行高、表头边缘调列宽
          </span>
          <span>更新于 {formatDate(table.updatedAt)}</span>
        </div>
      </Card>

      <div className="mt-4 flex items-start gap-2 rounded-lg border border-dashed bg-muted/20 px-3 py-2.5 text-[11px] leading-5 text-muted-foreground">
        <HardDrive className="mt-0.5 size-3.5 shrink-0" />
        数据保存在浏览器 localStorage 中；「复制」会导出为制表符分隔文本，可直接粘贴到 Excel。
      </div>

      <ConfirmDialog
        open={pendingDeleteColumn !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteColumn(null)
        }}
        title="删除字段"
        description={`确定删除字段「${deletingColumnName}」吗？该字段的所有单元格内容都会被移除，此操作无法撤销。`}
        confirmLabel="删除字段"
        destructive
        onConfirm={confirmRemoveColumn}
      />
    </motion.div>
  )
}
