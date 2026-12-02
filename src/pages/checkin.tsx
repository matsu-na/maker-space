import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarCheck,
  CircleCheck,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router'

import { CheckInMap } from '@/components/checkin-map'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { fetchCheckIns, type CheckInRecord } from '@/lib/checkin'
import { errorMessage } from '@/lib/errors'
import { loadSupabaseConfig } from '@/lib/supabase-config'
import { cn } from '@/lib/utils'

const WEEKS = 26
const DAY_COUNT = WEEKS * 7
const CONFIG_EVENT = 'maker-space:supabase-config-changed'
const WEEKDAY_LABELS = ['日', '', '二', '', '四', '', '六']
const CELL_SIZE = '0.875rem'

type DayCell = {
  key: string
  checked: boolean
  inFuture: boolean
  month: number
}

type CheckInSummary = {
  days: DayCell[]
  checkedDays: number
  todayChecked: boolean
  lastCheckedAt: string | null
  monthLabels: { week: number; label: string }[]
}

function dayKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function summarize(records: CheckInRecord[]): CheckInSummary {
  const checkedKeys = new Set<string>()
  let lastCheckedAt: string | null = null

  for (const record of records) {
    const date = new Date(record.recorded_at)
    if (Number.isNaN(date.getTime())) continue
    checkedKeys.add(dayKey(date))
    if (!lastCheckedAt) lastCheckedAt = record.recorded_at
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const endOfWeek = new Date(today)
  endOfWeek.setDate(today.getDate() + (6 - today.getDay()))
  const start = new Date(endOfWeek)
  start.setDate(endOfWeek.getDate() - DAY_COUNT + 1)

  const days: DayCell[] = Array.from({ length: DAY_COUNT }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const key = dayKey(date)
    return {
      key,
      checked: checkedKeys.has(key),
      inFuture: date > today,
      month: date.getMonth(),
    }
  })

  const monthLabels: { week: number; label: string }[] = []
  let lastMonth = -1
  days.forEach((day, index) => {
    if (index % 7 !== 0) return
    if (day.month === lastMonth) return
    monthLabels.push({
      week: index / 7,
      label: `${day.month + 1} 月`,
    })
    lastMonth = day.month
  })

  const todayIndex = DAY_COUNT - 7 + today.getDay()

  return {
    days,
    checkedDays: days.filter((day) => day.checked).length,
    todayChecked: days[todayIndex]?.checked ?? false,
    lastCheckedAt,
    monthLabels,
  }
}

/** 同一天只保留最新一条记录，用于列表展示。 */
function uniqueDailyRecords(records: CheckInRecord[]) {
  const seen = new Set<string>()
  return records.filter((record) => {
    const date = new Date(record.recorded_at)
    if (Number.isNaN(date.getTime())) return false
    const key = dayKey(date)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function cellClass(day: DayCell) {
  if (day.inFuture) return 'bg-transparent'
  return day.checked ? 'bg-primary' : 'bg-muted'
}

function formatShortTime(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${month}-${day} ${hours}:${minutes}`
}

function isConfigured() {
  const config = loadSupabaseConfig()
  return Boolean(config.url && config.anonKey)
}

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string | number
  icon: LucideIcon
}) {
  return (
    <Card className="gap-2 py-4">
      <CardContent className="flex items-center justify-between gap-3 px-4">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="mt-1 truncate text-2xl font-semibold tracking-tight">
            {value}
          </p>
        </div>
        <Icon className="size-5 shrink-0 text-muted-foreground/70" />
      </CardContent>
    </Card>
  )
}

export function CheckInPage() {
  const [records, setRecords] = useState<CheckInRecord[]>([])
  const [configured, setConfigured] = useState(isConfigured)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  const load = useCallback(async () => {
    setConfigured(isConfigured())
    setError(null)

    if (!isConfigured()) {
      setRecords([])
      return
    }

    setLoading(true)
    try {
      const since = new Date()
      since.setDate(since.getDate() - DAY_COUNT)
      setRecords(await fetchCheckIns(since))
    } catch (loadError) {
      setError(errorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    window.addEventListener(CONFIG_EVENT, load)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener(CONFIG_EVENT, load)
    }
  }, [load])

  const { days, checkedDays, todayChecked, lastCheckedAt, monthLabels } =
    useMemo(() => summarize(records), [records])
  const dailyRecords = useMemo(
    () => uniqueDailyRecords(records),
    [records],
  )
  // 选中的日期（热力图格子 key）→ 当天那条记录；默认不选中时地图定位最近一次。
  const selectedRecord = useMemo(() => {
    if (!selectedDay) return null
    return (
      records.find((record) => {
        const date = new Date(record.recorded_at)
        return !Number.isNaN(date.getTime()) && dayKey(date) === selectedDay
      }) ?? null
    )
  }, [records, selectedDay])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="max-w-xl text-sm leading-6 text-muted-foreground">
          只读查看打卡数据：热力图展示最近 {WEEKS} 周的打卡日期，同一天只算一次。
          数据读取自你自己的 Supabase 项目。
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void load()}
          disabled={!configured || loading}
        >
          {loading ? (
            <LoaderCircle className="animate-spin" />
          ) : (
            <RefreshCw />
          )}
          刷新
        </Button>
      </div>

      {error ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {!configured ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="size-4 text-muted-foreground" />
              先连接 Supabase
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-6 text-muted-foreground">
            请到{' '}
            <Link
              to="/storage"
              className="font-medium text-foreground underline underline-offset-4"
            >
              存储页
            </Link>{' '}
            填写 Project URL 与 Publishable key，并创建打卡表，即可查看打卡数据。
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
            <div className="min-w-0 space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard
                  label="今日打卡"
                  value={todayChecked ? '已打卡' : '未打卡'}
                  icon={todayChecked ? CircleCheck : CalendarCheck}
                />
                <StatCard
                  label={`近 ${WEEKS} 周打卡`}
                  value={`${checkedDays} 天`}
                  icon={Sparkles}
                />
                <StatCard
                  label="最后打卡"
                  value={formatShortTime(lastCheckedAt)}
                  icon={MapPin}
                />
              </div>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-4">
                  <CardTitle className="text-base">打卡热力图</CardTitle>
                  <div className="flex items-center gap-2">
                    {selectedDay ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedDay(null)}
                      >
                        查看最近一次
                      </Button>
                    ) : null}
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span>未打卡</span>
                      <span className="size-3 rounded-[2px] bg-muted" />
                      <span className="size-3 rounded-[2px] bg-primary" />
                      <span>已打卡</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {selectedDay ? (
                    <p className="mb-2 text-[11px] text-muted-foreground">
                      已选中 {selectedDay} · 右侧地图已定位到当天的打卡位置。
                    </p>
                  ) : null}
                  <div className="overflow-x-auto pb-1">
                    <div className="inline-flex flex-col gap-1.5">
                      <div className="flex gap-2">
                        <div className="w-5 shrink-0" />
                        <div
                          className="grid gap-1"
                          style={{ gridTemplateColumns: `repeat(${WEEKS}, ${CELL_SIZE})` }}
                        >
                          {monthLabels.map((month) => (
                            <span
                              key={month.week}
                              className="whitespace-nowrap text-[10px] text-muted-foreground"
                              style={{ gridColumn: month.week + 1 }}
                            >
                              {month.label}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="grid w-5 shrink-0 grid-rows-7 gap-1 text-[9px] leading-[0.875rem] text-muted-foreground">
                          {WEEKDAY_LABELS.map((label, index) => (
                            <span key={index}>{label}</span>
                          ))}
                        </div>
                        <div
                          className="grid grid-flow-col grid-rows-7 gap-1"
                          style={{ gridAutoColumns: CELL_SIZE }}
                        >
                          {days.map((day) => (
                            <button
                              key={day.key}
                              type="button"
                              disabled={!day.checked}
                              onClick={() => setSelectedDay(day.key)}
                              title={`${day.key} · ${day.checked ? '已打卡（点击在地图查看）' : '未打卡'}`}
                              className={cn(
                                'size-3.5 rounded-[3px]',
                                cellClass(day),
                                day.checked && 'cursor-pointer',
                                selectedDay === day.key &&
                                  'ring-2 ring-foreground ring-offset-1 ring-offset-background',
                              )}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <CheckInMap records={dailyRecords} selectedRecord={selectedRecord} />
          </div>
        </>
      )}
    </div>
  )
}
