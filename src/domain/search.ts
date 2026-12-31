import type { Library, SearchIndex } from './types'

export interface SearchResult {
  materialNumber: number
  order: number
  materialTitle: string
  volumeCode: string
  volumeTitle: string
  sectionId: string
  sectionTitle: string
  snippet: string
  score: number
}

export interface HighlightSegment {
  text: string
  match: boolean
}

export interface SearchResponse {
  results: SearchResult[]
  total: number
}

export const SEARCH_LIMIT = 80
const SNIPPET_RADIUS = 100

export function normalizeSearch(value: string): string {
  return value.toLocaleLowerCase('ru-RU').replaceAll('ё', 'е')
}

export function queryTerms(query: string): string[] {
  const terms = normalizeSearch(query).match(/[\p{L}\p{N}]+(?:[.-][\p{L}\p{N}]+)*/gu) ?? []
  return [...new Set(terms)]
}

export function searchContent(
  index: SearchIndex,
  library: Library,
  query: string,
  limit = SEARCH_LIMIT,
): SearchResponse {
  const terms = queryTerms(query)
  if (terms.length === 0) return { results: [], total: 0 }
  const normalizedQuery = normalizeSearch(query).trim()
  const materials = new Map(library.materials.map((material) => [material.number, material]))
  const results: SearchResult[] = []

  for (const entry of index.entries) {
    const material = materials.get(entry.number)
    if (!material) continue
    const titleHaystack = normalizeSearch(
      [material.title, ...material.aliases, material.summary, ...material.tags].join(' '),
    )
    const normalizedTitle = normalizeSearch(material.title)

    for (const section of entry.sections) {
      const sectionTitle = normalizeSearch(section.title)
      const text = normalizeSearch(section.text)
      const haystack = `${titleHaystack} ${sectionTitle} ${text}`
      if (!terms.every((term) => haystack.includes(term))) continue

      const score = scoreMatch({
        normalizedQuery,
        normalizedTitle,
        titleHaystack,
        sectionTitle,
        text,
        terms,
      })
      results.push({
        materialNumber: material.number,
        order: entry.order,
        materialTitle: material.title,
        volumeCode: material.volumeCode,
        volumeTitle: material.volumeTitle,
        sectionId: section.id,
        sectionTitle: section.title,
        snippet: makeSnippet(section.text, terms),
        score,
      })
    }
  }

  const sorted = results.sort((left, right) => {
    if (right.score !== left.score) return right.score - left.score
    if (left.order !== right.order) return left.order - right.order
    return left.sectionId.localeCompare(right.sectionId)
  })
  return {
    results: sorted.slice(0, Math.max(1, Math.min(limit, SEARCH_LIMIT))),
    total: sorted.length,
  }
}

function scoreMatch({
  normalizedQuery,
  normalizedTitle,
  titleHaystack,
  sectionTitle,
  text,
  terms,
}: {
  normalizedQuery: string
  normalizedTitle: string
  titleHaystack: string
  sectionTitle: string
  text: string
  terms: string[]
}): number {
  let score = 0
  if (normalizedQuery.length > 0 && normalizedTitle.includes(normalizedQuery)) score += 160
  if (titleHaystack.includes(normalizedQuery)) score += 70
  if (sectionTitle.includes(normalizedQuery)) score += 55
  for (const term of terms) {
    if (normalizedTitle.includes(term)) score += 24
    if (titleHaystack.includes(term)) score += 9
    if (sectionTitle.includes(term)) score += 7
    score += Math.min(30, countOccurrences(text, term) * 3)
  }
  return score
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0
  let count = 0
  let cursor = 0
  while (cursor < haystack.length) {
    const index = haystack.indexOf(needle, cursor)
    if (index < 0) break
    count += 1
    cursor = index + needle.length
  }
  return count
}

function nearestWordBoundary(text: string, index: number, direction: -1 | 1): number {
  if (direction === -1) {
    let cursor = Math.max(0, index)
    while (cursor > 0 && /[\p{L}\p{N}]/u.test(text[cursor - 1] ?? '')) cursor -= 1
    return cursor
  }
  let cursor = Math.min(text.length, index)
  while (cursor < text.length && /[\p{L}\p{N}]/u.test(text[cursor] ?? '')) cursor += 1
  return cursor
}

export function makeSnippet(text: string, terms: readonly string[]): string {
  const clean = text.replace(/\s+/gu, ' ').trim()
  if (!clean) return ''
  const normalized = normalizeSearch(clean)
  let first = -1
  for (const term of terms) {
    const index = normalized.indexOf(term)
    if (index >= 0 && (first < 0 || index < first)) first = index
  }

  if (first < 0) {
    return clean.length <= SNIPPET_RADIUS * 2 ? clean : `${clean.slice(0, SNIPPET_RADIUS * 2)}…`
  }

  let start = Math.max(0, first - SNIPPET_RADIUS)
  let end = Math.min(clean.length, first + SNIPPET_RADIUS)
  start = nearestWordBoundary(clean, start, -1)
  end = nearestWordBoundary(clean, end, 1)
  const prefix = start > 0 ? '…' : ''
  const suffix = end < clean.length ? '…' : ''
  return `${prefix}${clean.slice(start, end).trim()}${suffix}`
}

export function highlightText(text: string, terms: readonly string[]): HighlightSegment[] {
  if (text.length === 0) return []
  const normalized = normalizeSearch(text)
  const ranges: Array<{ start: number; end: number }> = []
  for (const term of terms) {
    if (!term) continue
    let cursor = 0
    while (cursor < normalized.length) {
      const found = normalized.indexOf(term, cursor)
      if (found < 0) break
      ranges.push({ start: found, end: found + term.length })
      cursor = found + term.length
    }
  }
  if (ranges.length === 0) return [{ text, match: false }]
  ranges.sort((left, right) => left.start - right.start || right.end - left.end)

  const merged: Array<{ start: number; end: number }> = []
  for (const range of ranges) {
    const last = merged[merged.length - 1]
    if (last && range.start <= last.end) {
      last.end = Math.max(last.end, range.end)
    } else {
      merged.push({ ...range })
    }
  }

  const segments: HighlightSegment[] = []
  let cursor = 0
  for (const range of merged) {
    if (range.start > cursor) segments.push({ text: text.slice(cursor, range.start), match: false })
    segments.push({ text: text.slice(range.start, range.end), match: true })
    cursor = range.end
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false })
  return segments
}

export function searchResultHref(
  result: Pick<SearchResult, 'materialNumber' | 'sectionId'>,
): string {
  const base = `#/material/${String(result.materialNumber)}`
  return result.sectionId ? `${base}?at=${encodeURIComponent(result.sectionId)}` : base
}
