import type { ConceptArt, Scheme } from '../domain/types'

export interface LightboxItem {
  src: string
  fullSrc: string
  caption: string
  alt: string
  kind: 'scheme' | 'concept'
  width: number
  height: number
}

export function conceptArtLightboxItem(art: ConceptArt): LightboxItem {
  return {
    src: art.src,
    fullSrc: art.sources[art.sources.length - 1]?.src ?? art.src,
    caption: art.title,
    alt: art.alt,
    kind: 'concept',
    width: art.width,
    height: art.height,
  }
}

export function schemeLightboxItem(scheme: Scheme): LightboxItem {
  return {
    src: scheme.mediaPath,
    fullSrc: scheme.mediaPath,
    caption: scheme.caption,
    alt: scheme.alt,
    kind: 'scheme',
    width: scheme.width,
    height: scheme.height,
  }
}
