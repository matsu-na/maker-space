export const MEMO_TABLE_STORAGE_KEY = 'maker-space-memo-table'
const LEGACY_MEMOS_STORAGE_KEY = 'maker-space-memos'

export const DEFAULT_COLUMN_WIDTH = 180
export const MIN_COLUMN_WIDTH = 100
export const MAX_COLUMN_WIDTH = 600

export const DEFAULT_ROW_HEIGHT = 40
export const MIN_ROW_HEIGHT = 32
export const MAX_ROW_HEIGHT = 400

export type MemoColumn = {
  id: string
  title: string
  width?: number
}

export type MemoRow = {
  id: string
  cells: string[]
  height?: number
}

export type MemoTable = {
  columns: MemoColumn[]
  rows: MemoRow[]
  updatedAt: string
}

export function makeMemoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function asWidth(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  return Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, Math.round(value)))
}

function asHeight(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  return Math.min(MAX_ROW_HEIGHT, Math.max(MIN_ROW_HEIGHT, Math.round(value)))
}

function defaultTable(): MemoTable {
  return {
    columns: [
      { id: makeMemoId(), title: '标题', width: DEFAULT_COLUMN_WIDTH },
      { id: makeMemoId(), title: '内容', width: DEFAULT_COLUMN_WIDTH },
      { id: makeMemoId(), title: '备注', width: DEFAULT_COLUMN_WIDTH },
    ],
    rows: [
      { id: makeMemoId(), cells: ['', '', ''], height: DEFAULT_ROW_HEIGHT },
      { id: makeMemoId(), cells: ['', '', ''], height: DEFAULT_ROW_HEIGHT },
    ],
    updatedAt: new Date().toISOString(),
  }
}

function normalizeTable(value: unknown): MemoTable | null {
  if (!value || typeof value !== 'object') return null

  const raw = value as Record<string, unknown>
  if (!Array.isArray(raw.columns) || !Array.isArray(raw.rows)) return null

  const columns: MemoColumn[] = raw.columns
    .filter((item): item is Record<string, unknown> => {
      return !!item && typeof item === 'object'
    })
    .map((item) => ({
      id: asString(item.id, makeMemoId()),
      title: asString(item.title),
      width: asWidth(item.width) ?? DEFAULT_COLUMN_WIDTH,
    }))

  const rows: MemoRow[] = raw.rows
    .filter((item): item is Record<string, unknown> => {
      return !!item && typeof item === 'object'
    })
    .map((item) => ({
      id: asString(item.id, makeMemoId()),
      cells: Array.isArray(item.cells)
        ? item.cells.map((cell) => asString(cell))
        : [],
      height: asHeight(item.height) ?? DEFAULT_ROW_HEIGHT,
    }))
    .map((row) => ({
      id: row.id,
      cells: columns.map((_, index) => row.cells[index] ?? ''),
      height: row.height,
    }))

  return {
    columns,
    rows,
    updatedAt: asString(raw.updatedAt, new Date().toISOString()),
  }
}

/** 兼容旧版「标题 + 内容」备忘录，避免升级后数据丢失。 */
function migrateLegacyMemos(): MemoTable | null {
  try {
    const raw = window.localStorage.getItem(LEGACY_MEMOS_STORAGE_KEY)
    if (!raw) return null

    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return null

    const columns: MemoColumn[] = [
      { id: makeMemoId(), title: '标题', width: DEFAULT_COLUMN_WIDTH },
      { id: makeMemoId(), title: '内容', width: DEFAULT_COLUMN_WIDTH },
      { id: makeMemoId(), title: '更新时间', width: DEFAULT_COLUMN_WIDTH },
    ]
    const rows: MemoRow[] = parsed
      .filter((item): item is Record<string, unknown> => {
        return !!item && typeof item === 'object'
      })
      .map((item) => ({
        id: makeMemoId(),
        cells: [
          asString(item.title),
          asString(item.content),
          asString(item.updatedAt),
        ],
        height: DEFAULT_ROW_HEIGHT,
      }))

    return { columns, rows, updatedAt: new Date().toISOString() }
  } catch {
    return null
  }
}

/** 从本机 localStorage 读取表格，数据异常时安全降级。 */
export function loadMemoTable(): MemoTable {
  if (typeof window === 'undefined') return defaultTable()

  try {
    const raw = window.localStorage.getItem(MEMO_TABLE_STORAGE_KEY)
    if (raw) {
      return normalizeTable(JSON.parse(raw)) ?? defaultTable()
    }
    return migrateLegacyMemos() ?? defaultTable()
  } catch {
    return defaultTable()
  }
}

/** 将整张表格写回本机，并通知同页其他组件刷新。 */
export function saveMemoTable(table: MemoTable): void {
  window.localStorage.setItem(MEMO_TABLE_STORAGE_KEY, JSON.stringify(table))
  window.dispatchEvent(new Event('maker-space:memos-changed'))
}

/** 导出为制表符分隔文本，方便粘贴到 Excel / 表格软件。 */
export function tableToTsv(table: MemoTable): string {
  const escape = (value: string) => value.replace(/\t/g, ' ').replace(/\r?\n/g, ' ')
  const header = table.columns.map((column) => escape(column.title)).join('\t')
  const lines = table.rows.map((row) =>
    table.columns.map((_, index) => escape(row.cells[index] ?? '')).join('\t'),
  )
  return [header, ...lines].join('\n')
}
