import { pinyin } from 'pinyin-pro'

export type NavigationTarget = 'internal' | 'external'

export type NavigationPage = {
  title: string
  description: string
  url: string
  type: NavigationTarget
  icon?: string
  tags: string[]
  /** 不填时：站内当前页打开，站外新标签页打开。 */
  newTab?: boolean
}

export type NavigationCategory = {
  title: string
  description: string
  icon?: string
  pages: NavigationPage[]
}

export type NavigationData = {
  title: string
  description: string
  categories: NavigationCategory[]
}

const NAVIGATION_URL = `${import.meta.env.BASE_URL}navigation.json`

function asString(value: unknown, fallback = '') {
  return typeof value === 'string' && value.trim()
    ? value.trim()
    : fallback
}

function parsePage(value: unknown): NavigationPage | null {
  if (!value || typeof value !== 'object') return null

  const raw = value as Record<string, unknown>
  const title = asString(raw.title)
  const url = asString(raw.url)
  if (!title || !url) return null

  const explicitType = asString(raw.type).toLowerCase()
  const type: NavigationTarget =
    explicitType === 'external' || explicitType === 'internal'
      ? explicitType
      : /^(https?:)?\/\//i.test(url)
        ? 'external'
        : 'internal'

  return {
    title,
    description: asString(raw.description),
    url,
    type,
    icon: asString(raw.icon) || undefined,
    tags: Array.isArray(raw.tags)
      ? raw.tags
          .filter((tag): tag is string => typeof tag === 'string' && !!tag.trim())
          .map((tag) => tag.trim())
      : [],
    newTab:
      raw.newTab === true ? true : raw.newTab === false ? false : undefined,
  }
}

function parseCategory(value: unknown, index: number): NavigationCategory | null {
  if (!value || typeof value !== 'object') return null

  const raw = value as Record<string, unknown>
  const pages = Array.isArray(raw.pages)
    ? raw.pages
        .map(parsePage)
        .filter((page): page is NavigationPage => page !== null)
    : []

  if (pages.length === 0) return null

  return {
    title: asString(raw.title, `分类 ${index + 1}`),
    description: asString(raw.description),
    icon: asString(raw.icon) || undefined,
    pages,
  }
}

function parseNavigationData(value: unknown): NavigationData {
  if (!value || typeof value !== 'object') {
    throw new Error('导航配置格式不正确')
  }

  const raw = value as Record<string, unknown>
  if (!Array.isArray(raw.categories)) {
    throw new Error('导航配置缺少 categories 数组')
  }

  const categories = raw.categories
    .map((category, index) => parseCategory(category, index))
    .filter((category): category is NavigationCategory => category !== null)

  if (categories.length === 0) {
    throw new Error('导航配置中没有可用页面')
  }

  return {
    title: asString(raw.title, '导航'),
    description: asString(raw.description),
    categories,
  }
}

/** 从 public/navigation.json 读取导航配置；带 BASE_URL，兼容 GitHub Pages 子路径。 */
export async function loadNavigation(signal?: AbortSignal): Promise<NavigationData> {
  const response = await fetch(NAVIGATION_URL, { signal, cache: 'no-cache' })
  if (!response.ok) {
    throw new Error(`读取导航配置失败（HTTP ${response.status}）`)
  }

  return parseNavigationData(await response.json())
}

function pinyinOf(text: string) {
  return pinyin(text, { toneType: 'none', type: 'array' }).join('')
}

function initialsOf(text: string) {
  return pinyin(text, { pattern: 'first', toneType: 'none' })
    .replace(/[^a-z]/gi, '')
    .toLowerCase()
}

/** 支持标题、描述、地址、标签、分类名，以及拼音全拼与首字母搜索。 */
export function matchesNavigationPage(
  page: NavigationPage,
  category: NavigationCategory,
  terms: string[],
) {
  if (terms.length === 0) return true

  const parts = [
    page.title,
    page.description,
    page.url,
    category.title,
    category.description,
    ...page.tags,
  ]
  const haystack = [
    parts.join(' '),
    parts.map(pinyinOf).join(' '),
    parts.map(initialsOf).join(' '),
  ]
    .join(' ')
    .toLowerCase()

  return terms.every((term) => haystack.includes(term))
}
