/**
 * Разбор исходников корпуса. Модуль не пишет на диск и не знает про приложение:
 * на входе — прочитанные строки, на выходе — детерминированные структуры.
 */
import path from 'node:path'
import { parse as parseYaml } from 'yaml'

export function normalizeSlashes(value) {
  return String(value).replaceAll('\\', '/')
}

export function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

export function parseFrontmatter(text) {
  const source = stripBom(text)
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source)
  if (!match) return { data: {}, body: source }
  let data
  try {
    data = parseYaml(match[1]) ?? {}
  } catch (error) {
    throw new Error(
      `YAML-паспорт не разобран: ${error instanceof Error ? error.message : String(error)}`,
    )
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error('YAML-паспорт должен быть объектом')
  }
  return { data, body: source.slice(match[0].length) }
}

/**
 * @typedef {object} VolumeSource
 * @property {string} code
 * @property {string} folder
 * @property {string} title
 * @property {string} description
 * @property {string[]} materialFiles
 * @property {Map<string, string>} summaries
 */

/**
 * Карта томов и материалов из `Тома/README.md`.
 * Описание тома — первый непустой абзац после заголовка; порядок материалов
 * сохраняется как порядок чтения.
 */
export function parseVolumeMap(readme) {
  const lines = normalizeSlashes(readme).split(/\r?\n/)
  /** @type {VolumeSource[]} */
  const volumes = []
  /** @type {VolumeSource | null} */
  let current = null

  for (const rawLine of lines) {
    const line = rawLine.trim()
    const heading = /^## (\d+)_(.+)$/u.exec(line)
    if (heading) {
      const code = heading[1]
      const folderTitle = heading[2]
      if (!code || !folderTitle) continue
      current = {
        code,
        folder: `${code}_${folderTitle}`,
        title: folderTitle.replaceAll('_', ' '),
        description: '',
        materialFiles: [],
        summaries: new Map(),
      }
      volumes.push(current)
      continue
    }

    if (line.startsWith('## ')) {
      current = null
      continue
    }
    if (!current) continue

    if (!current.description && line && !line.startsWith('|') && !line.startsWith('#')) {
      current.description = line
    }

    const row = /^\|\s*\[([^\]]+)\]\(([^)]+)\)\s*\|\s*(.*?)\s*\|$/u.exec(line)
    if (!row) continue
    const href = normalizeSlashes(decodeURIComponent(row[2])).replace(/^\.\//u, '')
    const file = path.posix.join('Тома', href)
    if (!current.materialFiles.includes(file)) current.materialFiles.push(file)
    current.summaries.set(file, row[3])
  }

  return volumes
}

export function parseRoutes(tomaReadme) {
  const lines = normalizeSlashes(tomaReadme).split(/\r?\n/)
  const start = lines.findIndex((line) => /^###\s+Маршруты чтения\s*$/u.test(line.trim()))
  if (start < 0) return []

  const items = []
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index]?.trim() ?? ''
    if (/^#{2,3}\s+/u.test(line)) break
    const item = /^\d+\.\s+(.+)$/u.exec(line)
    if (!item?.[1]) continue
    const markdown = item[1]
    const label = /^\*\*(.+?)\*\*/u.exec(markdown)?.[1] ?? `Маршрут ${items.length + 1}`
    items.push({ id: `route-${items.length + 1}`, title: label, markdown })
  }
  return items
}

/** Подписи к ассетам: текст ссылки из корневого README — человеческое имя схемы. */
export function parseAssetCaptions(rootReadme) {
  const captions = new Map()
  for (const match of normalizeSlashes(rootReadme).matchAll(/\[([^\]]+)\]\(([^)]+)\)/gu)) {
    const text = match[1].trim()
    const href = match[2].trim()
    if (!text || !href) continue
    const normalized = normalizeSlashes(decodeURIComponent(href)).replace(/^\.\//u, '')
    if (!normalized.startsWith('assets/')) continue
    if (!captions.has(normalized)) captions.set(normalized, text)
  }
  return captions
}

/** Первый абзац после заголовка проекта — краткое описание мира. */
export function parseProjectDescription(rootReadme) {
  const lines = normalizeSlashes(rootReadme).split(/\r?\n/)
  const headingIndex = lines.findIndex((line) => /^#\s+\S/u.test(line))
  if (headingIndex < 0) return ''
  for (let index = headingIndex + 1; index < lines.length; index += 1) {
    const line = lines[index]?.trim() ?? ''
    if (!line) continue
    if (line.startsWith('#')) return ''
    const description = line.replace(/^Мир ОСЬ:\s*/u, '').trim()
    return description ? description[0].toLocaleUpperCase('ru-RU') + description.slice(1) : ''
  }
  return ''
}

export function parseSvgInfo(text, file = 'svg') {
  const svgTag = /<svg\b[^>]*>/iu.exec(text)?.[0] ?? ''
  const attr = (name) => {
    const match = new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, 'iu').exec(svgTag)
    return match?.[1] ?? null
  }
  const dimension = (raw) => {
    if (!raw) return null
    const number = Number.parseFloat(raw)
    return Number.isFinite(number) && number > 0 ? Math.round(number) : null
  }
  const viewBox =
    attr('viewBox')
      ?.trim()
      .split(/[\s,]+/u)
      .map(Number) ?? []
  const width =
    dimension(attr('width')) ?? (Number.isFinite(viewBox[2]) ? Math.round(viewBox[2]) : null)
  const height =
    dimension(attr('height')) ?? (Number.isFinite(viewBox[3]) ? Math.round(viewBox[3]) : null)
  if (!width || !height) throw new Error(`${file}: не удалось определить размеры SVG`)

  const title = /<title\b[^>]*>([\s\S]*?)<\/title>/iu.exec(text)?.[1]?.trim() ?? ''
  const description = /<desc\b[^>]*>([\s\S]*?)<\/desc>/iu.exec(text)?.[1]?.trim() ?? ''
  return {
    width,
    height,
    title: decodeEntities(stripTags(title)),
    description: decodeEntities(stripTags(description)),
  }
}

export function decodeEntities(text) {
  return text
    .replace(/&#x([0-9a-f]+);/giu, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&#(\d+);/gu, (_, code) => String.fromCodePoint(Number.parseInt(code, 10)))
    .replaceAll('&nbsp;', '\u00A0')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&')
}

export function stripTags(text) {
  return text.replace(/<[^>]*>/gu, '')
}
