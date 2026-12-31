import type { MaterialContent, SearchIndex } from '../domain/types'

const materialLoaders = import.meta.glob<{ default: MaterialContent }>(
  '../generated/materials/*.json',
)

export async function loadMaterialContent(number: number): Promise<MaterialContent> {
  const key = `../generated/materials/${String(number).padStart(3, '0')}.json`
  const loader = materialLoaders[key]
  if (!loader) throw new Error(`Материал ${number} не найден в сборке`)
  const module = await loader()
  return module.default
}

export async function loadSearchIndex(): Promise<SearchIndex> {
  const module = await import('../generated/search.json')
  return module.default as unknown as SearchIndex
}
