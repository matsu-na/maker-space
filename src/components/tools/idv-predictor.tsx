import {
  Ban,
  ChevronDown,
  Database,
  LoaderCircle,
  RefreshCw,
  ScrollText,
  Search,
  Swords,
  TriangleAlert,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { pinyin } from 'pinyin-pro'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  insertIdvRecord,
  loadIdvBanRecords,
  loadIdvReferenceData,
  type IdvCharacter,
  type IdvReferenceData,
} from '@/lib/idv-data'
import { isHunter, predict, type PredictionResult } from '@/lib/idv-predict'
import { loadSupabaseConfig } from '@/lib/supabase-config'
import { cn } from '@/lib/utils'

type Bans = [string, string, string]

function formatTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function hasSupabaseConfig() {
  const config = loadSupabaseConfig()
  return Boolean(config.url.trim() && config.anonKey.trim())
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

/** 角色名转拼音首字母，如「红夫人」→ HFR；非中文字符原样保留并转大写。 */
function initialsOf(name: string) {
  return pinyin(name, { pattern: 'first', toneType: 'none' })
    .replace(/[^a-z]/gi, '')
    .toUpperCase()
}

/** 支持空格分隔的多个关键词，全部命中才显示。 */
function filterCharacters(list: IdvCharacter[], query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (terms.length === 0) return list

  return list.filter((character) => {
    const fullPinyin = pinyin(character.name, {
      toneType: 'none',
      type: 'array',
    }).join('')
    const haystack = [
      character.name,
      character.faction,
      initialsOf(character.name),
      fullPinyin,
    ]
      .join(' ')
      .toLowerCase()
    return terms.every((term) => haystack.includes(term))
  })
}

type CharacterSearchProps = {
  value: string
  onChange: (value: string) => void
  placeholder: string
  label: string
}

function CharacterSearch({
  value,
  onChange,
  placeholder,
  label,
}: CharacterSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            onChange('')
            event.currentTarget.blur()
          }
        }}
        placeholder={placeholder}
        aria-label={label}
        className="h-8 bg-background pl-8 pr-9 text-xs"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange('')
            inputRef.current?.focus()
          }}
          aria-label="清空角色搜索"
          className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}

type InitialFilterProps = {
  value: string
  onChange: (value: string) => void
  available: Set<string>
  label: string
}

function InitialFilter({
  value,
  onChange,
  available,
  label,
}: InitialFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange('')}
        aria-pressed={!value}
        className={cn(
          'h-6 rounded px-1.5 font-mono text-[10px] leading-none transition-colors',
          !value
            ? 'bg-primary font-semibold text-primary-foreground'
            : 'text-muted-foreground hover:bg-accent hover:text-foreground',
        )}
      >
        全部
      </button>
      {LETTERS.map((letter) => {
        const enabled = available.has(letter)
        const selected = value === letter
        return (
          <button
            key={letter}
            type="button"
            disabled={!enabled}
            onClick={() => onChange(selected ? '' : letter)}
            aria-pressed={selected}
            className={cn(
              'h-6 rounded px-1.5 font-mono text-[10px] leading-none transition-colors',
              selected
                ? 'bg-primary font-semibold text-primary-foreground'
                : enabled
                  ? 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  : 'cursor-not-allowed text-muted-foreground/30',
            )}
          >
            {letter}
          </button>
        )
      })}
    </div>
  )
}

export function IdvPredictorTool() {
  const [configured, setConfigured] = useState(hasSupabaseConfig)
  const [reference, setReference] = useState<IdvReferenceData | null>(null)
  const [loading, setLoading] = useState(hasSupabaseConfig)
  const [error, setError] = useState('')
  const [bans, setBans] = useState<Bans>(['', '', ''])
  const [banQuery, setBanQuery] = useState('')
  const [banLetter, setBanLetter] = useState('')
  const [hunterQuery, setHunterQuery] = useState('')
  const [hunterLetter, setHunterLetter] = useState('')
  const [mapId, setMapId] = useState('')
  const [result, setResult] = useState<PredictionResult | null>(null)
  const [predicting, setPredicting] = useState(false)
  const [hunterId, setHunterId] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')

  const load = useCallback(async () => {
    const config = loadSupabaseConfig()
    if (!config.url.trim() || !config.anonKey.trim()) {
      setConfigured(false)
      setReference(null)
      setResult(null)
      setLoading(false)
      return
    }

    setConfigured(true)
    setLoading(true)
    setError('')

    try {
      const next = await loadIdvReferenceData()
      setReference(next)
      setMapId((previous) =>
        next.maps.some((map) => map.id === previous)
          ? previous
          : (next.maps[0]?.id ?? ''),
      )
      setResult(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '加载数据失败')
      setReference(null)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!hasSupabaseConfig()) return

    let cancelled = false
    void loadIdvReferenceData()
      .then((next) => {
        if (cancelled) return
        setReference(next)
        setError('')
        setMapId((previous) =>
          next.maps.some((map) => map.id === previous)
            ? previous
            : (next.maps[0]?.id ?? ''),
        )
        setResult(null)
      })
      .catch((caught: unknown) => {
        if (cancelled) return
        setError(caught instanceof Error ? caught.message : '加载数据失败')
        setReference(null)
        setResult(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  /** 三个禁位顺序无关，只要选中至少两个角色即可。 */
  const hasEnoughBans = bans.filter(Boolean).length >= 2

  const handlePredict = async () => {
    if (!reference || !hasEnoughBans || !mapId) return

    setPredicting(true)
    setError('')

    try {
      const records = await loadIdvBanRecords()
      setResult(predict({ bans, mapId }, { ...reference, records }))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '查询对局记录失败')
      setResult(null)
    } finally {
      setPredicting(false)
    }
  }

  const characters = useMemo(() => reference?.characters ?? [], [reference])
  const banOptions = useMemo(() => {
    const survivors = characters.filter((c) => !isHunter(c))
    return survivors.length > 0 ? survivors : characters
  }, [characters])

  const hunterOptions = useMemo(() => {
    const hunters = characters.filter(isHunter)
    return hunters.length > 0 ? hunters : characters
  }, [characters])

  const visibleBanOptions = useMemo(() => {
    const byName = filterCharacters(banOptions, banQuery)
    return banLetter
      ? byName.filter((character) => initialsOf(character.name).startsWith(banLetter))
      : byName
  }, [banOptions, banQuery, banLetter])
  const visibleHunterOptions = useMemo(() => {
    const byName = filterCharacters(hunterOptions, hunterQuery)
    return hunterLetter
      ? byName.filter((character) =>
          initialsOf(character.name).startsWith(hunterLetter),
        )
      : byName
  }, [hunterOptions, hunterQuery, hunterLetter])

  const banLetters = useMemo(
    () => new Set(banOptions.map((character) => initialsOf(character.name)[0])),
    [banOptions],
  )
  const hunterLetters = useMemo(
    () =>
      new Set(hunterOptions.map((character) => initialsOf(character.name)[0])),
    [hunterOptions],
  )

  const nameById = useMemo(
    () => new Map(characters.map((c) => [c.id, c.name])),
    [characters],
  )
  const mapNameById = useMemo(
    () => new Map((reference?.maps ?? []).map((m) => [m.id, m.name])),
    [reference],
  )

  /** 点角色卡：未禁用则填入第一个空位，已禁用则取消；第三个位可留空。 */
  const handleCharacterClick = (id: string) => {
    if (!reference) return
    const existing = bans.indexOf(id)
    const next = [...bans] as Bans
    if (existing >= 0) {
      next[existing] = ''
    } else {
      const empty = next.findIndex((value) => !value)
      next[empty >= 0 ? empty : 2] = id
    }
    setResult(null)
    setBans(next)
  }

  const handleSave = async () => {
    if (!hasEnoughBans || !mapId || !hunterId) return

    setSaving(true)
    setSaveMessage('')

    try {
      await insertIdvRecord({ bans, mapId, actualCharacterId: hunterId })
      setSaveMessage('已保存，历史记录已更新')
      setHunterId('')
      await load()
    } catch (caught) {
      setSaveMessage(caught instanceof Error ? caught.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Database className="size-4 text-primary" />
            <span>数据概览</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono text-xl font-semibold tabular-nums text-primary">
              {reference?.recordCount ?? 0}
            </span>
            <span className="text-xs text-muted-foreground">对局</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono text-lg font-semibold tabular-nums">
              {reference?.characters.length ?? 0}
            </span>
            <span className="text-xs text-muted-foreground">角色</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono text-lg font-semibold tabular-nums">
              {reference?.maps.length ?? 0}
            </span>
            <span className="text-xs text-muted-foreground">地图</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!configured && (
            <span className="text-xs text-muted-foreground">未配置 Supabase</span>
          )}
          {loading && (
            <span className="text-xs text-muted-foreground">加载中…</span>
          )}
          {configured && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void load()}
              disabled={loading}
            >
              <RefreshCw
                className={cn('size-3.5', loading && 'animate-spin')}
              />
              刷新
            </Button>
          )}
          <Button asChild variant="outline" size="sm">
            <Link to="/storage">存储配置</Link>
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex shrink-0 items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <section className="flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm">
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-4 py-3">
            <div className="flex items-center gap-2">
              <Ban className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold tracking-tight">禁用阶段</h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              已选 {bans.filter(Boolean).length} / 3
            </span>
          </header>

          <div className="flex flex-col gap-4 p-4">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                  角色列表
                </p>
                <span className="text-[11px] text-muted-foreground">
                  {banQuery || banLetter
                    ? `找到 ${visibleBanOptions.length} / ${banOptions.length} 个角色`
                    : '点击加入禁用'}
                </span>
              </div>
              <CharacterSearch
                value={banQuery}
                onChange={setBanQuery}
                placeholder="搜索角色名或拼音首字母…"
                label="搜索可禁用角色"
              />
              <div className="mt-2">
                <InitialFilter
                  value={banLetter}
                  onChange={setBanLetter}
                  available={banLetters}
                  label="按拼音首字母筛选可禁用角色"
                />
              </div>
              {banOptions.length === 0 ? (
                <p className="mt-2 rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
                  暂无角色数据，请先导入角色。
                </p>
              ) : visibleBanOptions.length === 0 ? (
                <p className="mt-2 rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
                  没有匹配的角色，换个关键词试试。
                </p>
              ) : (
                <div className="mt-2 grid grid-cols-5 gap-1.5 sm:grid-cols-7 lg:grid-cols-9">
                  {visibleBanOptions.map((character) => {
                    const banned = bans.includes(character.id)
                    return (
                      <button
                        key={character.id}
                        type="button"
                        onClick={() => handleCharacterClick(character.id)}
                        className={cn(
                          'relative flex h-11 items-center justify-center rounded-lg border px-1 text-center transition-all',
                          banned
                            ? 'border-destructive bg-destructive/5'
                            : 'border-border bg-background hover:border-primary/60 hover:bg-accent',
                        )}
                      >
                        <span
                          className={cn(
                            'whitespace-nowrap text-sm font-medium leading-none',
                            banned && 'font-semibold text-destructive',
                          )}
                        >
                          {character.name}
                        </span>
                        {banned && (
                          <span className="absolute top-0.5 right-0.5 z-10 rounded bg-foreground px-1 py-px text-[9px] font-semibold leading-tight text-background">
                            禁
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  对战地图
                </p>
                <span className="text-[11px] text-muted-foreground">必选</span>
              </div>
              {(reference?.maps ?? []).length === 0 ? (
                <p className="rounded-lg border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
                  暂无地图数据。
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {(reference?.maps ?? []).map((map) => (
                    <button
                      key={map.id}
                      type="button"
                      onClick={() => {
                        setMapId(map.id)
                        setResult(null)
                      }}
                      className={cn(
                        'inline-flex items-center rounded-md border px-2.5 py-1.5 text-xs transition-all',
                        mapId === map.id
                          ? 'border-primary bg-primary/10 font-medium text-primary'
                          : 'border-border bg-background text-muted-foreground hover:border-primary/60 hover:bg-accent',
                      )}
                    >
                      {map.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 border-t bg-muted/20 px-4 py-3">
            <Button
              size="sm"
              onClick={() => void handlePredict()}
              disabled={!reference || !hasEnoughBans || !mapId || predicting}
            >
              {predicting ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <Swords className="size-3.5" />
              )}
              {predicting ? '查询中…' : '预测监管'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!reference}
              onClick={() => {
                if (!reference) return
                setBans(['', '', ''])
                setMapId(reference.maps[0]?.id ?? '')
                setResult(null)
              }}
            >
              重置禁选
            </Button>
            {result && (
              <span className="font-mono text-[11px] text-muted-foreground">
                基于 {result.totalRecords} 条有效记录
              </span>
            )}
          </div>
        </section>

        {result && (
          <section className="shrink-0 space-y-3 rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">
                预测结果
              </p>
              <Badge variant="outline" className="rounded-full text-[11px]">
                {result.confidenceLabel}
              </Badge>
            </div>

            {result.rows.length === 0 ? (
              <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
                历史记录中没有可用的监管者，请先录入对局。
              </p>
            ) : (
              <div className="space-y-2">
                {result.rows.slice(0, 3).map((row, index) => (
                  <div
                    key={row.id}
                    className={cn(
                      'grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border px-3 py-2',
                      index === 0 && 'border-primary bg-accent/40',
                    )}
                  >
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-sm font-medium">
                          {row.name}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-muted-foreground">
                          命中 {row.hits}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn(
                            'h-full rounded-full',
                            index === 0 ? 'bg-primary' : 'bg-primary/50',
                          )}
                          style={{
                            width: `${Math.max(row.probability * 100, 0.8)}%`,
                          }}
                        />
                      </div>
                    </div>
                    <span className="w-14 text-right font-mono text-sm font-semibold tabular-nums">
                      {(row.probability * 100).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            )}

            <p className="text-xs leading-relaxed text-muted-foreground">
              只显示概率最高的前三名。概率来自历史条件频率的分层回退：优先采信「相同禁位 + 相同地图」的样本，样本不足时逐级放宽到部分禁位、同地图与全局分布，并对每一层做拉普拉斯平滑。预测仅供参考。
            </p>
          </section>
        )}
        </div>

        <div className="flex flex-col gap-3">
          {result && (
            <details className="group rounded-xl border bg-card shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
                计算依据与命中记录
                <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="space-y-5 border-t px-4 py-4">
                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    参与计算的层级
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[380px] border-collapse text-xs">
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th className="py-2 pr-3 font-medium">层级</th>
                          <th className="py-2 pr-3 text-right font-medium">样本</th>
                          <th className="py-2 text-right font-medium">权重</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.layers.map((layer) => (
                          <tr key={layer.key} className="border-b last:border-0">
                            <td className="py-2 pr-3">{layer.label}</td>
                            <td className="py-2 pr-3 text-right font-mono tabular-nums">
                              {layer.samples}
                            </td>
                            <td className="py-2 text-right font-mono tabular-nums text-muted-foreground">
                              {layer.weight.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    完全匹配的历史对局（最多 20 条）
                  </p>
                  {result.matches.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      没有完全匹配的记录。
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[520px] border-collapse text-xs">
                        <thead>
                          <tr className="border-b text-left text-muted-foreground">
                            <th className="py-2 pr-3 font-medium">时间</th>
                            <th className="py-2 pr-3 font-medium">禁位</th>
                            <th className="py-2 pr-3 font-medium">地图</th>
                            <th className="py-2 font-medium">实际监管</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.matches.map((record) => (
                            <tr key={record.id} className="border-b last:border-0">
                              <td className="py-2 pr-3 font-mono tabular-nums text-muted-foreground">
                                {formatTime(record.created_at)}
                              </td>
                              <td className="py-2 pr-3">
                                {[
                                  record.human_1_id,
                                  record.human_2_id,
                                  record.human_3_id,
                                ]
                                  .map((id) => (id ? nameById.get(id) ?? '-' : '-'))
                                  .join(' / ')}
                              </td>
                              <td className="py-2 pr-3">
                                {record.map_id
                                  ? mapNameById.get(record.map_id) ??
                                    record.map_id.slice(0, 8)
                                  : '未记录'}
                              </td>
                              <td className="py-2 font-medium">
                                {record.actual_character_id
                                  ? nameById.get(record.actual_character_id) ??
                                    record.actual_character_id.slice(0, 8)
                                  : '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </details>
          )}

          <details className="group overflow-hidden rounded-xl border bg-card shadow-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between border-b bg-muted/30 px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              <div className="flex items-center gap-2">
                <ScrollText className="size-4 text-muted-foreground" />
                <span>录入本局结果</span>
              </div>
              <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-4 p-4">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    实际登场监管者
                  </p>
                  <span className="text-[11px] text-muted-foreground">
                    {hunterQuery || hunterLetter
                      ? `找到 ${visibleHunterOptions.length} / ${hunterOptions.length} 个角色`
                      : hunterId
                        ? '已选中'
                        : '点击选择'}
                  </span>
                </div>
                <CharacterSearch
                  value={hunterQuery}
                  onChange={setHunterQuery}
                  placeholder="搜索监管者名或拼音首字母…"
                  label="搜索监管者"
                />
                <div className="mt-2">
                  <InitialFilter
                    value={hunterLetter}
                    onChange={setHunterLetter}
                    available={hunterLetters}
                    label="按拼音首字母筛选监管者"
                  />
                </div>
                {hunterOptions.length === 0 ? (
                  <p className="mt-2 rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
                    暂无监管者数据，请先导入角色。
                  </p>
                ) : visibleHunterOptions.length === 0 ? (
                  <p className="mt-2 rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
                    没有匹配的角色，换个关键词试试。
                  </p>
                ) : (
                  <div className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-5 xl:grid-cols-6">
                    {visibleHunterOptions.map((character) => {
                      const selected = hunterId === character.id
                      return (
                        <button
                          key={character.id}
                          type="button"
                          onClick={() => {
                            setHunterId(character.id)
                            setSaveMessage('')
                          }}
                          className={cn(
                            'relative flex h-11 items-center justify-center rounded-lg border px-1 text-center transition-all',
                            selected
                              ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                              : 'border-border bg-background hover:border-primary/60 hover:bg-accent',
                          )}
                        >
                          <span
                            className={cn(
                              'whitespace-nowrap text-sm font-medium leading-none',
                              selected && 'font-semibold text-primary',
                            )}
                          >
                            {character.name}
                          </span>
                          {selected && (
                            <span className="absolute top-0.5 right-0.5 z-10 rounded bg-primary px-1 py-px text-[9px] font-semibold leading-tight text-primary-foreground">
                              选
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                <Button
                  size="sm"
                  onClick={() => void handleSave()}
                  disabled={
                    !reference || !hasEnoughBans || !mapId || !hunterId || saving
                  }
                >
                  {saving && <LoaderCircle className="size-3.5 animate-spin" />}
                  保存记录
                </Button>
                {saveMessage && (
                  <span className="text-xs text-muted-foreground">
                    {saveMessage}
                  </span>
                )}
              </div>
            </div>
          </details>
        </div>
      </div>
    </div>
  )
}
