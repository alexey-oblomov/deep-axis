type PluralForms = readonly [one: string, few: string, many: string]

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const rounded = Math.trunc(value)
  return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/gu, '\u00A0')
}

export function formatDepthRange(min: number, max: number): string {
  return `${formatNumber(min)}–${formatNumber(max)}\u00A0км`
}

export function formatMaterialNumber(value: number): string {
  return String(value).padStart(3, '0')
}

export function formatMinutes(minutes: number): string {
  return `~${String(minutes)}\u00A0мин`
}

export function pluralRu(value: number, forms: PluralForms): string {
  const mod10 = Math.abs(value) % 10
  const mod100 = Math.abs(value) % 100
  if (mod10 === 1 && mod100 !== 11) return forms[0]
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1]
  return forms[2]
}

export function countLabel(value: number, forms: PluralForms): string {
  return `${formatNumber(value)}\u00A0${pluralRu(value, forms)}`
}

export const MATERIAL_FORMS = ['материал', 'материала', 'материалов'] as const
export const VOLUME_FORMS = ['том', 'тома', 'томов'] as const
export const SECTION_FORMS = ['раздел', 'раздела', 'разделов'] as const
export const SCHEME_FORMS = ['схема', 'схемы', 'схем'] as const
export const CONCEPT_FORMS = ['концепт-арт', 'концепт-арта', 'концепт-артов'] as const
export const RESULT_FORMS = ['результат', 'результата', 'результатов'] as const
