import type { ComponentType } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  Braces,
  CaseSensitive,
  Clock3,
  CopyCheck,
  Dices,
  Fingerprint,
  Hash,
  Link2,
  LockKeyhole,
  Palette,
  ShieldCheck,
  Swords,
} from 'lucide-react'

import {
  Base64Tool,
  HashTool,
  JsonTool,
  TimestampTool,
  UrlTool,
} from '@/components/tools/data-tools'
import { IdvPredictorTool } from '@/components/tools/idv-predictor'
import {
  ColorTool,
  PasswordTool,
  UuidTool,
} from '@/components/tools/generator-tools'
import {
  CaseConvertTool,
  DedupeTool,
  TextStatsTool,
} from '@/components/tools/text-tools'

export type ToolInfo = {
  key: string
  title: string
  description: string
  icon: LucideIcon
  tags: string[]
  component: ComponentType
}

export const tools: ToolInfo[] = [
  {
    key: 'stats',
    title: '文本统计',
    description: '统计字数、词数、行数与 UTF-8 字节数',
    icon: Hash,
    tags: ['文本', '统计'],
    component: TextStatsTool,
  },
  {
    key: 'case',
    title: '命名风格转换',
    description: '驼峰、下划线、短横线等命名风格互转',
    icon: CaseSensitive,
    tags: ['文本', '格式'],
    component: CaseConvertTool,
  },
  {
    key: 'dedupe',
    title: '文本去重',
    description: '按行去重，保留原有顺序并忽略空行',
    icon: CopyCheck,
    tags: ['文本', '清理'],
    component: DedupeTool,
  },
  {
    key: 'base64',
    title: 'Base64 编解码',
    description: '支持中文等 UTF-8 字符的编码与解码',
    icon: LockKeyhole,
    tags: ['编码', '转换'],
    component: Base64Tool,
  },
  {
    key: 'url',
    title: 'URL 编解码',
    description: '对链接与参数做百分号编码或解码',
    icon: Link2,
    tags: ['编码', 'Web'],
    component: UrlTool,
  },
  {
    key: 'json',
    title: 'JSON 格式化',
    description: '校验、缩进与压缩 JSON 文本',
    icon: Braces,
    tags: ['开发', '格式化'],
    component: JsonTool,
  },
  {
    key: 'timestamp',
    title: '时间戳转换',
    description: '秒 / 毫秒时间戳与日期时间互转',
    icon: Clock3,
    tags: ['开发', '时间'],
    component: TimestampTool,
  },
  {
    key: 'hash',
    title: '哈希计算',
    description: 'SHA-1 / 256 / 384 / 512 摘要计算',
    icon: ShieldCheck,
    tags: ['开发', '安全'],
    component: HashTool,
  },
  {
    key: 'password',
    title: '随机密码',
    description: '使用加密安全随机数生成高强度密码',
    icon: Dices,
    tags: ['生成', '安全'],
    component: PasswordTool,
  },
  {
    key: 'uuid',
    title: 'UUID 生成',
    description: '一次批量生成多个 UUID v4',
    icon: Fingerprint,
    tags: ['生成', '开发'],
    component: UuidTool,
  },
  {
    key: 'color',
    title: '颜色转换',
    description: 'HEX 与 RGB 互转，支持可视化取色',
    icon: Palette,
    tags: ['生成', '设计'],
    component: ColorTool,
  },
  {
    key: 'idv-predict',
    title: '第五人格排位预测',
    description: '按监管禁位与地图，从历史对局推算监管者概率',
    icon: Swords,
    tags: ['第五人格', '预测', '数据'],
    component: IdvPredictorTool,
  },
]

export const toolsByKey = new Map(tools.map((tool) => [tool.key, tool]))

export function toolPath(key: string) {
  return `/tools/${encodeURIComponent(key)}`
}
