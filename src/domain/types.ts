export interface WorldRules {
  bigMesas: number
  smallMesas: number
  livingDepthMinKm: number
  livingDepthMaxKm: number
  sectors: number
  shafts: number
  mainVeins: number
  verticals: number
  reserveBiosads: number
  reserveBiosadCapacity: number
  bigMesaPopulation: number
  smallMesaPopulation: number
  smallMesaPopulationMin: number
  smallMesaPopulationMax: number
}

export interface Volume {
  code: string
  folder: string
  title: string
  description: string
  materialNumbers: number[]
  materialCount: number
  schemeCount: number
  conceptArtIds: string[]
}

export interface Scheme {
  id: string
  kind: 'scheme'
  assetPath: string
  mediaPath: string
  caption: string
  alt: string
  description: string
  width: number
  height: number
  volumeCode: string
  sourceFile: string
}

export interface ConceptArtSource {
  width: number
  src: string
}

export interface ConceptArt {
  id: string
  scene: string
  title: string
  alt: string
  materialNumber: number
  width: number
  height: number
  sourceFile: string
  src: string
  sources: ConceptArtSource[]
}

export interface MaterialMeta {
  number: number
  order: number
  title: string
  subtitle: string | null
  summary: string
  type: string
  status: string
  aliases: string[]
  tags: string[]
  volumeCode: string
  volumeTitle: string
  sectionCount: number
  figureCount: number
  readingMinutes: number
  wordCount: number
  conceptArtId: string | null
  previousNumber: number | null
  nextNumber: number | null
  figureIds: string[]
  sourceFile: string
}

export interface Route {
  id: string
  title: string
  html: string
}

export interface LibraryStats {
  volumes: number
  materials: number
  sections: number
  schemes: number
  conceptArt: number
  words: number
  routes: number
}

export interface World {
  name: string
  description: string
  population: number | null
  rules: WorldRules
}

export interface Library {
  schemaVersion: string
  world: World
  stats: LibraryStats
  volumes: Volume[]
  materials: MaterialMeta[]
  routes: Route[]
  schemes: Scheme[]
  conceptArt: ConceptArt[]
}

export interface TocItem {
  id: string
  address: string | null
  title: string
}

export interface MaterialContent {
  number: number
  html: string
  toc: TocItem[]
  words: number
  minutes: number
}

export interface SearchSection {
  id: string
  title: string
  text: string
}

export interface SearchEntry {
  number: number
  order: number
  sections: SearchSection[]
}

export interface SearchIndex {
  schemaVersion: string
  entries: SearchEntry[]
}
