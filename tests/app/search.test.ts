import { describe, expect, it } from 'vitest'
import searchJson from '../../src/generated/search.json'
import { library } from '../../src/data/library'
import {
  highlightText,
  makeSnippet,
  normalizeSearch,
  queryTerms,
  searchContent,
  searchResultHref,
  SEARCH_LIMIT,
} from '../../src/domain/search'
import type { SearchIndex } from '../../src/domain/types'

const searchIndex = searchJson as unknown as SearchIndex

describe('поиск', () => {
  it('нормализует регистр и различает е/ё как одну букву', () => {
    expect(normalizeSearch('Перелёты')).toBe('перелеты')
    expect(queryTerms('  Меза-0, «Сердце»! ')).toEqual(['меза-0', 'сердце'])
    expect(queryTerms('1.4.3.')).toEqual(['1.4.3'])
    expect(queryTerms('   ')).toEqual([])
  })

  it('находит материалы по корпусу', () => {
    const response = searchContent(searchIndex, library, 'Кокон')
    expect(response.total).toBeGreaterThan(0)
    expect(response.results.length).toBeGreaterThan(0)
    expect(response.results.length).toBeLessThanOrEqual(SEARCH_LIMIT)
    expect(response.total).toBeGreaterThanOrEqual(response.results.length)
    expect(response.results[0]?.snippet).toContain('Кокон')
  })

  it('не зависит от регистра и различает ё/е одинаково', () => {
    const lower = searchContent(searchIndex, library, 'кокон')
    const upper = searchContent(searchIndex, library, 'КОКОН')
    expect(upper.total).toBe(lower.total)
    const withYo = searchContent(searchIndex, library, 'перелёты')
    const withoutYo = searchContent(searchIndex, library, 'перелеты')
    expect(withYo.total).toBe(withoutYo.total)
    expect(withYo.total).toBeGreaterThan(0)
  })

  it('учитывает все слова запроса', () => {
    const response = searchContent(searchIndex, library, 'кокон сердце')
    expect(response.total).toBeGreaterThan(0)
    for (const result of response.results) {
      const material = library.materials.find((item) => item.number === result.materialNumber)
      const entry = searchIndex.entries.find((item) => item.number === result.materialNumber)
      const section = entry?.sections.find((item) => item.id === result.sectionId)
      const text = normalizeSearch(
        [
          material?.title,
          ...(material?.aliases ?? []),
          material?.summary,
          ...(material?.tags ?? []),
          section?.title,
          section?.text,
        ].join(' '),
      )
      expect(text).toContain('кокон')
      expect(text).toContain('сердце')
    }
  })

  it('возвращает пустое состояние без запроса и при промахе', () => {
    expect(searchContent(searchIndex, library, '')).toEqual({ results: [], total: 0 })
    expect(searchContent(searchIndex, library, 'абракадабра-из-ниоткуда')).toEqual({
      results: [],
      total: 0,
    })
  })

  it('уважает лимит, но не теряет общее число совпадений', () => {
    const full = searchContent(searchIndex, library, 'ОСЬ')
    const limited = searchContent(searchIndex, library, 'ОСЬ', 2)
    expect(full.results.length).toBeLessThanOrEqual(SEARCH_LIMIT)
    expect(limited.results).toHaveLength(2)
    expect(limited.total).toBe(full.total)
    expect(limited.results[0]).toEqual(full.results[0])
  })

  it('строит сниппет и подсветку без потери текста', () => {
    const snippet = makeSnippet('Вода, воздух и еда держат Сад. Вода возвращается.', ['вода'])
    expect(snippet.toLocaleLowerCase('ru-RU')).toContain('вода')
    expect(snippet.length).toBeLessThan(300)
    expect(makeSnippet('', ['вода'])).toBe('')
    expect(makeSnippet('Короткий текст', ['нет'])).toBe('Короткий текст')

    const segments = highlightText('Кокон и коконы', ['кокон'])
    expect(segments.map((segment) => segment.text).join('')).toBe('Кокон и коконы')
    expect(segments.filter((segment) => segment.match).length).toBe(2)
    expect(segments[0]).toEqual({ text: 'Кокон', match: true })
    expect(highlightText('Текст', ['нет'])).toEqual([{ text: 'Текст', match: false }])
    expect(highlightText('', ['текст'])).toEqual([])
  })

  it('ведёт в раздел материала, если он известен', () => {
    expect(searchResultHref({ materialNumber: 5, sectionId: 's-5-2' })).toBe(
      '#/material/5?at=s-5-2',
    )
    expect(searchResultHref({ materialNumber: 5, sectionId: '' })).toBe('#/material/5')
  })
})
