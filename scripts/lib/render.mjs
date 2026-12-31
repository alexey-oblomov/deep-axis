/**
 * Markdown-слой читателя. Превращает материал Obsidian в безопасный HTML
 * для чтения: wiki-ссылки, встроенные схемы, таблицы, блоки кода и якоря.
 */
import MarkdownIt from 'markdown-it'

const ADDRESS_RE = /^(\d+(?:\.\d+)+)\.?\s+(.+)$/u

const TRANSLIT = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
}

export function slugify(value) {
  return Array.from(String(value).toLowerCase())
    .map((character) => TRANSLIT[character] ?? character)
    .join('')
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 64)
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function capitalizeFirst(value) {
  const text = String(value).trim()
  if (!text) return ''
  return text[0].toLocaleUpperCase('ru-RU') + text.slice(1)
}

function numberSpacing(content) {
  return content.replace(/(\d)_(?=\d)/gu, '$1\u00A0')
}

function figureEmbedBlockRule(state, startLine, _endLine, silent) {
  const start = state.bMarks[startLine] + state.tShift[startLine]
  const max = state.eMarks[startLine]
  const line = state.src.slice(start, max).trim()
  if (!line.startsWith('![[') || !line.endsWith(']]')) return false
  const target = line.slice(3, -2).trim()
  if (!target || target.includes('[')) return false
  if (silent) return true

  const token = state.push('figure_embed', 'figure', 0)
  token.block = true
  token.meta = { target }
  token.content = target
  token.map = [startLine, startLine + 1]
  state.line = startLine + 1
  return true
}

function wikiLinkInlineRule(state, silent) {
  if (state.src.charCodeAt(state.pos) !== 0x5b) return false
  if (state.src.charCodeAt(state.pos + 1) !== 0x5b) return false
  if (state.pos > 0 && state.src.charCodeAt(state.pos - 1) === 0x21) return false

  const start = state.pos
  const end = state.src.indexOf(']]', start + 2)
  if (end < 0 || end <= start + 2) return false
  const raw = state.src.slice(start + 2, end)
  const pipe = raw.indexOf('|')
  const target = (pipe >= 0 ? raw.slice(0, pipe) : raw).trim()
  const label = pipe >= 0 ? raw.slice(pipe + 1).trim() : ''
  if (!target) return false

  if (!silent) {
    const token = state.push('wikilink', '', 0)
    token.meta = { target, label }
    token.content = label || target
  }
  state.pos = end + 2
  return true
}

export function createMarkdown() {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    breaks: false,
    typographer: false,
  })

  md.block.ruler.before('paragraph', 'figure_embed', figureEmbedBlockRule, {
    alt: ['paragraph', 'reference', 'blockquote', 'list'],
  })
  md.inline.ruler.before('link', 'wikilink', wikiLinkInlineRule)

  md.renderer.rules.figure_embed = (tokens, index, _options, env) => {
    const target = tokens[index]?.meta?.target
    if (typeof target !== 'string') return ''
    return env.renderFigure(target)
  }

  md.renderer.rules.wikilink = (tokens, index, _options, env) => {
    const meta = tokens[index]?.meta
    if (!meta || typeof meta.target !== 'string') return ''
    return env.renderWikiLink(meta)
  }

  md.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n'
  md.renderer.rules.table_close = () => '</table></div>\n'

  return md
}

function inlineText(token, env) {
  if (!token || token.type !== 'inline') return ''
  const parts = []
  for (const child of token.children ?? []) {
    if (child.type === 'text' || child.type === 'code_inline') {
      parts.push(child.content)
    } else if (child.type === 'softbreak' || child.type === 'hardbreak') {
      parts.push(' ')
    } else if (child.type === 'wikilink') {
      const meta = child.meta
      if (meta && typeof meta.target === 'string') {
        parts.push(env.resolveWikiTitle(meta))
      }
    } else if (child.type === 'image') {
      parts.push(child.content)
    }
  }
  return parts.join('')
}

function headingInfo(token, text) {
  const match = ADDRESS_RE.exec(text)
  if (!match?.[1] || !match[2]) return { address: null, title: text }
  return { address: match[1], title: match[2] }
}

function nextId(base, used) {
  let id = base
  let suffix = 2
  while (used.has(id)) {
    id = `${base}-${suffix}`
    suffix += 1
  }
  used.add(id)
  return id
}

function makeHeadingId({ level, address, title, currentH2, used }) {
  if (address) return nextId(`s-${address.replaceAll('.', '-')}`, used)
  if (level === 3 && currentH2?.address) {
    return nextId(
      `s-${currentH2.address.replaceAll('.', '-')}-${slugify(title) || 'section'}`,
      used,
    )
  }
  return nextId(`s-${slugify(title) || 'section'}`, used)
}

/**
 * Убирает H1 и необязательный подзаголовок H3: их показывает оболочка страницы.
 * Возвращает тело и подзаголовок.
 */
export function stripTitle(body) {
  const lines = String(body).split(/\r?\n/)
  const h1Index = lines.findIndex((line) => /^#\s+\S/u.test(line))
  if (h1Index < 0) return { body: String(body), subtitle: null }
  lines.splice(h1Index, 1)

  let next = h1Index
  while (next < lines.length && (lines[next] ?? '').trim() === '') next += 1
  const candidate = lines[next] ?? ''
  const subtitleMatch = /^###\s+(.+)$/u.exec(candidate.trim())
  if (!subtitleMatch?.[1]) return { body: lines.join('\n'), subtitle: null }
  lines.splice(next, 1)
  return { body: lines.join('\n'), subtitle: subtitleMatch[1].trim() }
}

function collectSearchText(tokens, env) {
  const sections = []
  let current = { id: '', title: 'Введение', text: [] }
  sections.push(current)

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]
    if (!token) continue

    if (token.type === 'heading_open') {
      const inline = tokens[index + 1]
      const text = inlineText(inline, env).trim()
      const info = headingInfo(token, text)
      if (token.tag === 'h2') {
        current = { id: token.attrGet('id') ?? '', title: text, text: [] }
        sections.push(current)
      } else if (token.tag === 'h3' && text) {
        current.text.push(`${info.title}. `)
      }
      index += 1
      continue
    }

    if (token.type === 'inline') {
      const text = inlineText(token, env)
      if (text) current.text.push(text)
      continue
    }

    if (token.type === 'fence' || token.type === 'code_block') {
      if (token.content) current.text.push(token.content)
      continue
    }

    if (token.type === 'figure_embed') {
      const target = token.meta?.target
      if (typeof target === 'string') {
        const figure = env.resolveFigureMeta(target)
        if (figure) current.text.push(`Схема: ${figure.caption}. `)
      }
    }
  }

  return sections
    .map((section) => ({
      ...section,
      title: section.title.replace(/\s+/gu, ' ').trim(),
      text: section.text.join(' ').replace(/\s+/gu, ' ').trim(),
    }))
    .filter((section) => section.id === '' || section.title || section.text)
}

function normalizeNumberText(tokens) {
  for (const token of tokens) {
    if (token.type !== 'inline') continue
    for (const child of token.children ?? []) {
      if (child.type === 'text') child.content = numberSpacing(child.content)
    }
  }
}

function collectWordCount(sections) {
  const text = sections.map((section) => `${section.title} ${section.text}`).join(' ')
  const words = text.trim() ? text.trim().split(/\s+/u).length : 0
  return { words, minutes: Math.max(1, Math.ceil(words / 180)) }
}

/**
 * Рендер материала. env должен уметь:
 *  - renderFigure(target) / resolveFigureMeta(target)
 *  - renderWikiLink(meta) / resolveWikiTitle(meta)
 */
export function renderMaterialBody(body, env) {
  const md = createMarkdown()
  const tokens = md.parse(body, env)
  const usedIds = new Set()
  const toc = []
  let currentH2 = null

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]
    if (token.type !== 'heading_open') continue
    if (token.tag !== 'h2' && token.tag !== 'h3') continue

    const inline = tokens[index + 1]
    const text = inlineText(inline, env).trim()
    const info = headingInfo(token, text)
    const id = makeHeadingId({
      level: token.tag === 'h2' ? 2 : 3,
      address: info.address,
      title: info.title,
      currentH2,
      used: usedIds,
    })
    token.attrSet('id', id)
    if (token.tag === 'h2') {
      currentH2 = { id, address: info.address }
      toc.push({ id, address: info.address, title: info.title })
    }
  }

  normalizeNumberText(tokens)
  const searchSections = collectSearchText(tokens, env)
  const { words, minutes } = collectWordCount(searchSections)
  const html = md.renderer.render(tokens, md.options, env).replace(/<!--[\s\S]*?-->/gu, '')

  return { html, toc, searchSections, words, minutes }
}

export function renderRouteHtml(markdown, env) {
  const md = new MarkdownIt({ html: false, linkify: true, breaks: false })
  const html = md.render(markdown, env)
  return html
    .replace(/^<p>/u, '')
    .replace(/<\/p>\s*$/u, '')
    .replace(/<strong>([\s\S]*?)<\/strong>\s*/u, '')
}
