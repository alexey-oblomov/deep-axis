import rawLibrary from '../generated/library.json'
import type { ConceptArt, Library, MaterialMeta, Scheme, Volume } from '../domain/types'

export const library = rawLibrary as unknown as Library

const materialsByNumber = new Map(library.materials.map((material) => [material.number, material]))
const volumesByCode = new Map(library.volumes.map((volume) => [volume.code, volume]))
const schemesById = new Map(library.schemes.map((scheme) => [scheme.id, scheme]))
const conceptArtById = new Map(library.conceptArt.map((art) => [art.id, art]))

export function getMaterial(number: number): MaterialMeta | undefined {
  return materialsByNumber.get(number)
}

export function getVolume(code: string): Volume | undefined {
  return volumesByCode.get(code)
}

export function getScheme(id: string): Scheme | undefined {
  return schemesById.get(id)
}

export function getConceptArt(id: string): ConceptArt | undefined {
  return conceptArtById.get(id)
}

export function getConceptArtForMaterial(material: MaterialMeta): ConceptArt | undefined {
  return material.conceptArtId ? getConceptArt(material.conceptArtId) : undefined
}

export function getMaterialsOfVolume(volume: Volume): MaterialMeta[] {
  return volume.materialNumbers
    .map((number) => getMaterial(number))
    .filter((material): material is MaterialMeta => material !== undefined)
}

export function getSchemesOfVolume(volumeCode: string): Scheme[] {
  return library.schemes.filter((scheme) => scheme.volumeCode === volumeCode)
}

export function getAdjacentMaterials(material: MaterialMeta): {
  previous: MaterialMeta | null
  next: MaterialMeta | null
} {
  return {
    previous:
      material.previousNumber === null ? null : (getMaterial(material.previousNumber) ?? null),
    next: material.nextNumber === null ? null : (getMaterial(material.nextNumber) ?? null),
  }
}
