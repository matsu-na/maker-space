import type { IdvBanRecord, IdvCharacter, IdvDataset } from '@/lib/idv-data'

export type PredictInput = {
  bans: string[]
  mapId: string | null
}

export type LayerStat = {
  key: string
  label: string
  samples: number
  weight: number
}

export type PredictionRow = {
  id: string
  name: string
  probability: number
  hits: number
}

export type PredictionResult = {
  rows: PredictionRow[]
  layers: LayerStat[]
  matches: IdvBanRecord[]
  totalRecords: number
  confidence: 'high' | 'medium' | 'low'
  confidenceLabel: string
}

const HUNTER_PATTERN = /监管|hunter/i
const SURVIVOR_PATTERN = /求生|survivor|human/i

export function isHunter(character: IdvCharacter) {
  return HUNTER_PATTERN.test(character.faction ?? '')
}

export function isSurvivor(character: IdvCharacter) {
  return SURVIVOR_PATTERN.test(character.faction ?? '')
}

type MatchContext = { overlap: number; sameMap: boolean; exact: boolean }
type LayerDef = {
  key: string
  label: string
  weight: number
  match: (context: MatchContext) => boolean
}

/**
 * 分层回退：优先采信「相同禁位 + 相同地图」的历史样本，样本不足时
 * 逐级放宽条件。越具体的层级权重越高，最底层用全局分布兜底。
 */
function buildLayers(withMap: boolean): LayerDef[] {
  if (!withMap) {
    return [
      {
        key: 'exact',
        label: '相同 3 个禁位',
        weight: 1,
        match: (context) => context.exact,
      },
      {
        key: 'overlap2',
        label: '命中 2 个禁位',
        weight: 0.45,
        match: (context) => context.overlap === 2 && !context.exact,
      },
      {
        key: 'overlap1',
        label: '命中 1 个禁位',
        weight: 0.18,
        match: (context) => context.overlap === 1 && !context.exact,
      },
      {
        key: 'global',
        label: '全部历史（兜底）',
        weight: 0.05,
        match: () => true,
      },
    ]
  }

  return [
    {
      key: 'exact-map',
      label: '相同禁位 + 相同地图',
      weight: 1,
      match: (context) => context.exact && context.sameMap,
    },
    {
      key: 'exact-other-map',
      label: '相同禁位 + 其他地图',
      weight: 0.6,
      match: (context) => context.exact && !context.sameMap,
    },
    {
      key: 'overlap2-map',
      label: '命中 2 个禁位 + 相同地图',
      weight: 0.35,
      match: (context) =>
        context.overlap === 2 && !context.exact && context.sameMap,
    },
    {
      key: 'overlap2-other-map',
      label: '命中 2 个禁位 + 其他地图',
      weight: 0.2,
      match: (context) =>
        context.overlap === 2 && !context.exact && !context.sameMap,
    },
    {
      key: 'overlap1-map',
      label: '命中 1 个禁位 + 相同地图',
      weight: 0.12,
      match: (context) =>
        context.overlap === 1 && !context.exact && context.sameMap,
    },
    {
      key: 'overlap1-other-map',
      label: '命中 1 个禁位 + 其他地图',
      weight: 0.07,
      match: (context) =>
        context.overlap === 1 && !context.exact && !context.sameMap,
    },
    {
      key: 'map-only',
      label: '相同地图（禁位无交集）',
      weight: 0.04,
      match: (context) => context.overlap === 0 && context.sameMap,
    },
    {
      key: 'global',
      label: '全部历史（兜底）',
      weight: 0.02,
      match: () => true,
    },
  ]
}

function recordBans(record: IdvBanRecord): string[] {
  return [record.human_1_id, record.human_2_id, record.human_3_id]
    .filter((id): id is string => Boolean(id))
    .sort()
}

function countHits(records: IdvBanRecord[]) {
  const counts = new Map<string, number>()
  for (const record of records) {
    const id = record.actual_character_id
    if (!id) continue
    counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return counts
}

/** 用禁位集合与地图推算各监管者出现的概率。禁位顺序不参与计算。 */
export function predict(
  input: PredictInput,
  dataset: IdvDataset,
): PredictionResult {
  const queryBans = [...new Set(input.bans.filter(Boolean))].sort()
  const withMap = Boolean(input.mapId)
  const nameById = new Map(dataset.characters.map((c) => [c.id, c.name]))
  const observed = new Set(
    dataset.records
      .map((record) => record.actual_character_id)
      .filter((id): id is string => Boolean(id)),
  )
  const candidateIds = [
    ...new Set([
      ...observed,
      ...dataset.characters.filter(isHunter).map((character) => character.id),
    ]),
  ]

  const scores = new Map(candidateIds.map((id) => [id, 0]))
  const layers: LayerStat[] = []

  if (queryBans.length > 0 && candidateIds.length > 0) {
    for (const layer of buildLayers(withMap)) {
      const members: IdvBanRecord[] = []

      for (const record of dataset.records) {
        if (!record.actual_character_id) continue

        const bans = recordBans(record)
        const overlap = queryBans.filter((id) => bans.includes(id)).length
        const sameMap = withMap ? record.map_id === input.mapId : true
        // 第三个禁位可留空：此时只要历史记录包含已填的禁位就算完全匹配。
        const exact = queryBans.every((id) => bans.includes(id))

        if (layer.match({ overlap, sameMap, exact })) members.push(record)
      }

      if (members.length === 0) continue

      const counts = countHits(members)
      const alpha = 1
      const denominator = members.length + alpha * candidateIds.length

      for (const id of candidateIds) {
        const conditional = ((counts.get(id) ?? 0) + alpha) / denominator
        scores.set(id, (scores.get(id) ?? 0) + layer.weight * conditional)
      }

      layers.push({
        key: layer.key,
        label: layer.label,
        samples: members.length,
        weight: layer.weight,
      })
    }
  }

  const exactRecords = dataset.records.filter((record) => {
    if (!record.actual_character_id) return false
    const bans = recordBans(record)
    if (queryBans.length === 0) return false
    if (!queryBans.every((id) => bans.includes(id))) return false
    if (withMap && record.map_id !== input.mapId) return false
    return true
  })
  const hits = countHits(exactRecords)

  const totalScore = [...scores.values()].reduce((sum, value) => sum + value, 0)
  const rows = candidateIds
    .map((id) => ({
      id,
      name: nameById.get(id) ?? id.slice(0, 8),
      probability: totalScore > 0 ? (scores.get(id) ?? 0) / totalScore : 0,
      hits: hits.get(id) ?? 0,
    }))
    .sort(
      (a, b) =>
        b.probability - a.probability ||
        b.hits - a.hits ||
        a.name.localeCompare(b.name, 'zh-CN'),
    )

  const topSamples = layers[0]?.samples ?? 0
  const confidence: PredictionResult['confidence'] =
    topSamples >= 20 ? 'high' : topSamples >= 5 ? 'medium' : 'low'
  const confidenceLabel =
    confidence === 'high'
      ? '样本充足'
      : confidence === 'medium'
        ? '样本一般'
        : '样本较少，仅供参考'

  return {
    rows,
    layers,
    matches: exactRecords.slice(0, 20),
    totalRecords: dataset.records.filter((record) =>
      Boolean(record.actual_character_id),
    ).length,
    confidence,
    confidenceLabel,
  }
}
