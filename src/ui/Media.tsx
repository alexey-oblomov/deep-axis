import { useState } from 'react'
import { getMaterial } from '../data/library'
import type { ConceptArt, Scheme } from '../domain/types'
import { formatMaterialNumber } from '../domain/format'
import { materialHref } from '../domain/route'
import { imageSources, mediaUrl } from '../lib/asset'
import { useLightbox } from './Lightbox'
import { conceptArtLightboxItem, schemeLightboxItem } from './lightboxItem'

interface ConceptArtImageProps {
  art: ConceptArt
  sizes: string
  loading: 'eager' | 'lazy'
}

export function ConceptArtImage({ art, sizes, loading }: ConceptArtImageProps) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return (
      <span className="image-fallback" role="img" aria-label={art.alt}>
        Иллюстрация не загрузилась
      </span>
    )
  }
  return (
    <img
      src={mediaUrl(art.src)}
      srcSet={imageSources(art.sources)}
      sizes={sizes}
      alt={art.alt}
      width={art.width}
      height={art.height}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}

export function ConceptArtFigure({
  art,
  sizes = '(max-width: 900px) 100vw, 820px',
  loading = 'lazy',
}: {
  art: ConceptArt
  sizes?: string
  loading?: 'eager' | 'lazy'
}) {
  const { open } = useLightbox()
  return (
    <figure className="concept-figure">
      <button
        type="button"
        className="media-button"
        onClick={() => open(conceptArtLightboxItem(art))}
        aria-label={`Открыть концепт-арт: ${art.title}`}
      >
        <ConceptArtImage art={art} sizes={sizes} loading={loading} />
        <span className="figure__hint">Увеличить</span>
      </button>
      <figcaption>
        <span className="label">Концепт-арт · не канон</span>
        <span className="concept-figure__title">{art.title}</span>
        <span className="concept-figure__scene">{art.scene}</span>
      </figcaption>
    </figure>
  )
}

export function ConceptArtCard({
  art,
  sizes = '(max-width: 720px) 100vw, 360px',
}: {
  art: ConceptArt
  sizes?: string
}) {
  const { open } = useLightbox()
  const material = getMaterial(art.materialNumber)
  return (
    <article className="art-card">
      <button
        type="button"
        className="media-button"
        onClick={() => open(conceptArtLightboxItem(art))}
        aria-label={`Открыть концепт-арт: ${art.title}`}
      >
        <ConceptArtImage art={art} sizes={sizes} loading="lazy" />
        <span className="figure__hint">Увеличить</span>
      </button>
      <div className="art-card__body">
        <p className="label">Концепт-арт · не канон</p>
        <h3>{art.title}</h3>
        <p className="art-card__meta">
          {art.scene}
          {material ? (
            <>
              {' · '}
              <a className="text-link" href={materialHref(material.number)}>
                материал {formatMaterialNumber(material.number)}
              </a>
            </>
          ) : null}
        </p>
      </div>
    </article>
  )
}

export function SchemeCard({ scheme }: { scheme: Scheme }) {
  const { open } = useLightbox()
  const [failed, setFailed] = useState(false)
  return (
    <figure className="scheme-card">
      <button
        type="button"
        className="media-button"
        onClick={() => open(schemeLightboxItem(scheme))}
        aria-label={`Открыть схему: ${scheme.caption}`}
      >
        {failed ? (
          <span className="image-fallback" role="img" aria-label={scheme.alt}>
            Схема не загрузилась
          </span>
        ) : (
          <img
            src={mediaUrl(scheme.mediaPath)}
            alt={scheme.alt}
            width={scheme.width}
            height={scheme.height}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
          />
        )}
        <span className="figure__hint">Увеличить</span>
      </button>
      <figcaption>
        <span className="figure__kind">Схема</span>
        <span>{scheme.caption}</span>
      </figcaption>
    </figure>
  )
}
