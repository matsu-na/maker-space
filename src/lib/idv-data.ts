import type { SupabaseClient } from '@supabase/supabase-js'

import { createSupabaseClient } from '@/lib/supabase'

export const IDV_CHARACTERS_TABLE = 'idv_characters'
export const IDV_MAPS_TABLE = 'idv_maps'
export const IDV_BAN_RECORDS_TABLE = 'idv_ban_records'

export type IdvCharacter = {
  id: string
  name: string
  faction: string
  is_active: boolean
}

export type IdvMap = {
  id: string
  name: string
  is_active: boolean
}

export type IdvBanRecord = {
  id: string
  human_1_id: string | null
  human_2_id: string | null
  human_3_id: string | null
  map_id: string | null
  actual_character_id: string | null
  created_at: string
}

/** 进入工具即加载的静态数据：全部角色、激活地图与对局总数。 */
export type IdvReferenceData = {
  characters: IdvCharacter[]
  maps: IdvMap[]
  recordCount: number
  fetchedAt: string
}

/** 点击预测时才查询的对局数据。 */
export type IdvDataset = IdvReferenceData & {
  records: IdvBanRecord[]
}

export type IdvRecordInput = {
  bans: [string, string, string]
  mapId: string
  actualCharacterId: string
}

const CHARACTER_COLUMNS = 'id,name,faction,is_active'
const MAP_COLUMNS = 'id,name,is_active'
const RECORD_COLUMNS =
  'id,human_1_id,human_2_id,human_3_id,map_id,actual_character_id,created_at'

const PAGE_SIZE = 1000
const MAX_PAGES = 50

/** 分页读取整张表，避开 PostgREST 默认单页条数上限。 */
async function fetchAll<T>(
  client: SupabaseClient,
  table: string,
  columns: string,
  orderColumn?: string,
  activeOnly = false,
): Promise<T[]> {
  const rows: T[] = []

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const from = page * PAGE_SIZE
    let query = client
      .from(table)
      .select(columns)
      .range(from, from + PAGE_SIZE - 1)

    if (activeOnly) {
      query = query.eq('is_active', true)
    }

    if (orderColumn) {
      query = query.order(orderColumn, { ascending: false })
    }

    const { data, error } = await query
    if (error) throw error

    const batch = (data ?? []) as T[]
    rows.push(...batch)
    if (batch.length < PAGE_SIZE) break
  }

  return rows
}

type QueryError = { code?: string; message: string }

function describeIdvError(error: QueryError): string {
  if (
    error.code === '42P01' ||
    /relation .* does not exist/i.test(error.message)
  ) {
    return '数据表不存在，请先在 Supabase SQL Editor 中执行建表语句'
  }

  if (
    error.code === '42501' ||
    /permission denied|row-level security/i.test(error.message)
  ) {
    return '没有 idv_* 表的访问权限，请为 anon 授予 SELECT 权限；启用 RLS 时还需添加读取策略'
  }

  return error.message
}

function toQueryError(error: unknown): QueryError {
  if (error instanceof Error) return { message: error.message }
  return { message: String(error) }
}

/** 进入工具时读取全部角色与激活地图，对局总数只用计数接口获取。 */
export async function loadIdvReferenceData(): Promise<IdvReferenceData> {
  const client = createSupabaseClient()

  try {
    const [characters, maps, countResult] = await Promise.all([
      fetchAll<IdvCharacter>(client, IDV_CHARACTERS_TABLE, CHARACTER_COLUMNS),
      fetchAll<IdvMap>(client, IDV_MAPS_TABLE, MAP_COLUMNS, undefined, true),
      client
        .from(IDV_BAN_RECORDS_TABLE)
        .select('id', { count: 'exact', head: true }),
    ])

    if (countResult.error) throw countResult.error

    return {
      characters,
      maps,
      recordCount: countResult.count ?? 0,
      fetchedAt: new Date().toISOString(),
    }
  } catch (error) {
    throw new Error(describeIdvError(toQueryError(error)))
  }
}

/** 点击预测后才读取全部历史对局。 */
export async function loadIdvBanRecords(): Promise<IdvBanRecord[]> {
  const client = createSupabaseClient()

  try {
    return await fetchAll<IdvBanRecord>(
      client,
      IDV_BAN_RECORDS_TABLE,
      RECORD_COLUMNS,
      'created_at',
    )
  } catch (error) {
    throw new Error(describeIdvError(toQueryError(error)))
  }
}

/** 新增一条对局记录，created_at 由数据库默认值生成。 */
export async function insertIdvRecord(
  input: IdvRecordInput,
): Promise<IdvBanRecord> {
  const client = createSupabaseClient()
  // UUID 列不接受空字符串，留空的禁位必须写成 null。
  const { data, error } = await client
    .from(IDV_BAN_RECORDS_TABLE)
    .insert({
      human_1_id: input.bans[0] || null,
      human_2_id: input.bans[1] || null,
      human_3_id: input.bans[2] || null,
      map_id: input.mapId || null,
      actual_character_id: input.actualCharacterId || null,
    })
    .select(RECORD_COLUMNS)
    .single()

  if (error) throw new Error(describeIdvError(error))
  return data as IdvBanRecord
}
