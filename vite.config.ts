import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { lanLivePlugin } from './live-plugin.js'

function listMarkdownFiles(dir: string): string[] {
  if (!existsSync(dir)) return []

  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(dir, entry.name)
    if (entry.isDirectory()) return listMarkdownFiles(fullPath)
    return entry.name.endsWith('.md') ? [fullPath] : []
  })
}

function readDocDate(filePath: string) {
  const source = readFileSync(filePath, 'utf8')
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source)
  if (frontmatter) {
    const match = /^date:\s*(\d{4}-\d{2}-\d{2})\s*$/m.exec(frontmatter[1])
    if (match) return match[1]
  }

  const fileName = filePath.split(/[\\/]/).pop() ?? ''
  const fromName = /^(\d{4}-\d{2}-\d{2})[-_]/.exec(fileName)
  return fromName?.[1] ?? null
}

function docsMetaPlugin() {
  const docsDir = fileURLToPath(new URL('./src/docs', import.meta.url))
  const virtualId = 'virtual:docs-meta'
  const resolvedId = `\0${virtualId}`

  return {
    name: 'maker-space-docs-meta',
    resolveId(id: string) {
      if (id === virtualId) return resolvedId
    },
    load(id: string) {
      if (id !== resolvedId) return

      const meta: Record<string, { date: string | null }> = {}
      for (const filePath of listMarkdownFiles(docsDir)) {
        const docId = relative(docsDir, filePath)
          .replace(/\.md$/, '')
          .split(sep)
          .join('/')
        meta[docId] = { date: readDocDate(filePath) }
      }

      return `export const docsMeta = ${JSON.stringify(meta)}`
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages 项目站点部署在 /maker-space/ 下；开发服务器仍使用根路径。
  base: command === 'build' || isPreview ? '/maker-space/' : '/',
  plugins: [react(), tailwindcss(), docsMetaPlugin(), lanLivePlugin()],
  // 直播需要手机通过局域网 IP 访问本机服务，不能只监听 localhost。
  server: {
    host: true,
  },
  preview: {
    host: true,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
}))
