import { describe, expect, it } from 'vitest'
import {
  countLabel,
  formatDepthRange,
  formatMaterialNumber,
  formatMinutes,
  formatNumber,
  MATERIAL_FORMS,
  pluralRu,
  SCHEME_FORMS,
} from '../../src/domain/format'

describe('форматы чисел и подписей', () => {
  it('ставит неразрывные пробелы в разряды', () => {
    expect(formatNumber(4_200_000)).toBe('4\u00A0200\u00A0000')
    expect(formatNumber(7)).toBe('7')
    expect(formatNumber(Number.NaN)).toBe('—')
  })

  it('форматирует глубину и минуты', () => {
    expect(formatDepthRange(18, 247)).toBe('18–247\u00A0км')
    expect(formatMinutes(11)).toBe('~11\u00A0мин')
  })

  it('дополняет номер материала до трёх цифр', () => {
    expect(formatMaterialNumber(1)).toBe('001')
    expect(formatMaterialNumber(37)).toBe('037')
  })

  it('склоняет русские подписи', () => {
    expect(pluralRu(1, SCHEME_FORMS)).toBe('схема')
    expect(pluralRu(2, SCHEME_FORMS)).toBe('схемы')
    expect(pluralRu(5, SCHEME_FORMS)).toBe('схем')
    expect(pluralRu(11, SCHEME_FORMS)).toBe('схем')
    expect(pluralRu(21, SCHEME_FORMS)).toBe('схема')
    expect(countLabel(37, MATERIAL_FORMS)).toBe('37\u00A0материалов')
  })
})
