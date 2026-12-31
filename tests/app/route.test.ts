import { describe, expect, it } from 'vitest'
import {
  galleryHref,
  materialHref,
  parseHash,
  routeKey,
  searchHref,
  shelfHref,
  themeHref,
} from '../../src/domain/route'

describe('маршруты', () => {
  it('разбирает главную, пустой hash и слеш', () => {
    expect(parseHash('')).toEqual({ name: 'home' })
    expect(parseHash('#')).toEqual({ name: 'home' })
    expect(parseHash('#/')).toEqual({ name: 'home' })
    expect(parseHash('#/shelf')).toEqual({ name: 'shelf' })
  })

  it('не считает якорь skip-link маршрутом приложения', () => {
    expect(parseHash('#main-content')).toBeNull()
    expect(parseHash('#schemes-20')).toBeNull()
  })

  it('разбирает том, материал и якорь раздела', () => {
    expect(parseHash('#/theme/20')).toEqual({ name: 'theme', volumeCode: '20' })
    expect(parseHash('#/material/5')).toEqual({ name: 'material', number: 5, at: null })
    expect(parseHash('#/material/5?at=s-5-2')).toEqual({
      name: 'material',
      number: 5,
      at: 's-5-2',
    })
  })

  it('декодирует русский запрос поиска', () => {
    expect(parseHash('#/search?q=%D0%9A%D0%BE%D0%BA%D0%BE%D0%BD')).toEqual({
      name: 'search',
      query: 'Кокон',
    })
    expect(parseHash('#/search')).toEqual({ name: 'search', query: '' })
  })

  it('возвращает not-found для неизвестного и битого адреса', () => {
    expect(parseHash('#/material/0')).toEqual({ name: 'not-found', path: '/material/0' })
    expect(parseHash('#/material/abc')).toEqual({ name: 'not-found', path: '/material/abc' })
    expect(parseHash('#/unknown')).toEqual({ name: 'not-found', path: '/unknown' })
    expect(parseHash('#/theme/%E0%A4%A')).toEqual({ name: 'not-found', path: '/theme/%E0%A4%A' })
  })

  it('строит href и не добавляет пустой якорь', () => {
    expect(materialHref(5)).toBe('#/material/5')
    expect(materialHref(5, 's-5-2')).toBe('#/material/5?at=s-5-2')
    expect(themeHref('90')).toBe('#/theme/90')
    expect(searchHref('  Венец  ')).toBe('#/search?q=%D0%92%D0%B5%D0%BD%D0%B5%D1%86')
    expect(searchHref('   ')).toBe('#/search')
    expect(galleryHref()).toBe('#/gallery')
    expect(shelfHref()).toBe('#/shelf')
  })

  it('различает ключи маршрута для фокуса и перерисовки', () => {
    expect(routeKey({ name: 'material', number: 5, at: null })).toBe('material:5:')
    expect(routeKey({ name: 'material', number: 5, at: 's-5-2' })).toBe('material:5:s-5-2')
    expect(routeKey({ name: 'search', query: 'a' })).not.toBe(
      routeKey({ name: 'search', query: 'b' }),
    )
    expect(routeKey({ name: 'shelf' })).toBe('shelf')
    expect(routeKey({ name: 'home' })).not.toBe(routeKey({ name: 'shelf' }))
  })
})
