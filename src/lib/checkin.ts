export const CHECKIN_TABLE = 'fuck_timer'

export type CheckInRecord = {
  id: number
  recorded_at: string
  location: string
  latitude: number
  longitude: number
}

export type CheckInLocation = {
  location: string
  latitude: number
  longitude: number
}

const CHECKIN_COLUMNS = 'id,recorded_at,location,latitude,longitude'

async function getSupabase() {
  const { createSupabaseClient } = await import('@/lib/supabase')
  return createSupabaseClient()
}

function describeDataError(error: {
  code?: string
  message: string
}): string {
  if (
    error.code === '42P01' ||
    /relation .* does not exist/i.test(error.message)
  ) {
    return `打卡表不存在，请先在 Supabase 中创建 ${CHECKIN_TABLE} 表`
  }

  if (
    error.code === '42501' ||
    /permission denied|row-level security/i.test(error.message)
  ) {
    return `没有打卡数据的访问权限，请为 ${CHECKIN_TABLE} 表配置 anon 的读取与插入策略`
  }

  return error.message
}

/** 读取打卡记录，默认只取最近 500 条。 */
export async function fetchCheckIns(since?: Date): Promise<CheckInRecord[]> {
  const supabase = await getSupabase()
  let query = supabase
    .from(CHECKIN_TABLE)
    .select(CHECKIN_COLUMNS)
    .order('recorded_at', { ascending: false })
    .limit(500)

  if (since) {
    query = query.gte('recorded_at', since.toISOString())
  }

  const { data, error } = await query
  if (error) {
    throw new Error(describeDataError(error))
  }

  return (data ?? []) as CheckInRecord[]
}

/** 写入一条打卡记录，recorded_at 由数据库默认值生成。 */
export async function createCheckIn(
  input: CheckInLocation,
): Promise<CheckInRecord> {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from(CHECKIN_TABLE)
    .insert({
      location: input.location,
      latitude: input.latitude,
      longitude: input.longitude,
    })
    .select(CHECKIN_COLUMNS)
    .single()

  if (error) {
    throw new Error(describeDataError(error))
  }

  return data as CheckInRecord
}

/** 通过浏览器定位取得当前经纬度。定位需要 HTTPS 或 localhost。 */
export function getCurrentLocation(): Promise<CheckInLocation> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('当前浏览器不支持定位功能'))
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        resolve({
          latitude,
          longitude,
          location: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
        })
      },
      (error) => {
        const messages: Record<number, string> = {
          1: '定位权限被拒绝，请在浏览器设置中允许访问位置',
          2: '暂时无法获取位置，请稍后重试',
          3: '定位超时，请检查设备的定位服务',
        }
        reject(new Error(messages[error.code] ?? '获取位置失败'))
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    )
  })
}
