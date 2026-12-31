import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { getAdjacentMaterials, getConceptArtForMaterial, getMaterial } from '../../data/library'
import { loadMaterialContent } from '../../data/loadMaterial'
import {
  countLabel,
  formatMaterialNumber,
  formatMinutes,
  SCHEME_FORMS,
  SECTION_FORMS,
} from '../../domain/format'
import { materialHref, shelfHref, themeHref } from '../../domain/route'
import type { MaterialContent, TocItem } from '../../domain/types'
import { useActiveHeading } from '../../lib/useActiveHeading'
import { useLightbox } from '../../ui/Lightbox'
import { ConceptArtFigure } from '../../ui/Media'
import { NotFoundPage } from '../not-found/NotFoundPage'

interface LoadState {
  number: number
  status: 'loading' | 'ready' | 'error'
  content: MaterialContent | null
  error: string
}

function Toc({
  items,
  activeId,
  onSelect,
}: {
  items: TocItem[]
  activeId: string | null
  onSelect: (id: string) => void
}) {
  return (
    <ol className="toc">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            className="toc__link"
            onClick={() => onSelect(item.id)}
            aria-current={activeId === item.id ? 'location' : undefined}
            aria-label={item.address ? `${item.address} ${item.title}` : item.title}
          >
            <span className="toc__address">{item.address ?? ''}</span>
            <span>{item.title}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function MaterialPage({ number, at }: { number: number; at: string | null }) {
  const meta = getMaterial(number)
  const [loadState, setLoadState] = useState<LoadState>({
    number,
    status: 'loading',
    content: null,
    error: '',
  })
  const [retry, setRetry] = useState(0)
  const [tocOpen, setTocOpen] = useState(false)
  const articleRef = useRef<HTMLDivElement>(null)
  const { open } = useLightbox()

  useEffect(() => {
    let cancelled = false
    setLoadState({ number, status: 'loading', content: null, error: '' })
    loadMaterialContent(number)
      .then((content) => {
        if (!cancelled) setLoadState({ number, status: 'ready', content, error: '' })
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadState({
            number,
            status: 'error',
            content: null,
            error: error instanceof Error ? error.message : String(error),
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [number, retry])

  const effectiveStatus = loadState.number === number ? loadState.status : 'loading'
  const content = effectiveStatus === 'ready' ? loadState.content : null
  const toc = useMemo(() => content?.toc ?? [], [content])
  const tocIds = useMemo(() => toc.map((item) => item.id), [toc])
  const [activeId, setActiveId] = useActiveHeading(tocIds, content !== null)

  useEffect(() => {
    setTocOpen(false)
  }, [number])

  useEffect(() => {
    if (!content || !at) return
    const target = document.getElementById(at)
    if (!target) return
    target.scrollIntoView({ behavior: 'auto', block: 'start' })
    setActiveId(at)
  }, [at, content, setActiveId])

  useEffect(() => {
    const article = articleRef.current
    if (!article) return
    const handleImageError = (event: Event) => {
      const target = event.target
      if (!(target instanceof HTMLImageElement)) return
      const figure = target.closest('.figure')
      if (figure instanceof HTMLElement) {
        figure.classList.add('figure--failed')
        figure.querySelector('.figure__fallback')?.removeAttribute('hidden')
      }
    }
    article.addEventListener('error', handleImageError, true)
    return () => article.removeEventListener('error', handleImageError, true)
  }, [content])

  const selectSection = useCallback(
    (id: string) => {
      const target = document.getElementById(id)
      if (!target) return
      target.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      })
      setActiveId(id)
      window.history.replaceState(null, '', materialHref(number, id))
    },
    [number, setActiveId],
  )

  if (!meta) return <NotFoundPage path={materialHref(number)} />

  const conceptArt = getConceptArtForMaterial(meta)
  const adjacent = getAdjacentMaterials(meta)
  const sectionCount = content?.toc.length ?? meta.sectionCount

  return (
    <article className="material-page">
      <nav className="breadcrumbs" aria-label="Хлебные крошки">
        <a href={shelfHref()}>Полка</a>
        <span aria-hidden="true">/</span>
        <a href={themeHref(meta.volumeCode)}>{meta.volumeTitle}</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Материал {formatMaterialNumber(meta.number)}</span>
      </nav>

      <header className="page-head material-head">
        <p className="eyebrow">
          Материал {formatMaterialNumber(meta.number)} · Том {meta.volumeCode}
        </p>
        <h1 id="page-title" tabIndex={-1}>
          {meta.title}
        </h1>
        {meta.subtitle ? <p className="material-head__subtitle">{meta.subtitle}</p> : null}
        <p className="page-head__lead">{meta.summary}</p>
        <ul className="meta-list" aria-label="Паспорт материала">
          <li>{meta.type}</li>
          <li>{meta.status}</li>
          <li>{countLabel(sectionCount, SECTION_FORMS)}</li>
          {meta.figureCount > 0 ? <li>{countLabel(meta.figureCount, SCHEME_FORMS)}</li> : null}
          <li>{formatMinutes(meta.readingMinutes)}</li>
        </ul>
        {meta.tags.length > 0 ? (
          <ul className="tag-list" aria-label="Теги материала">
            {meta.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        ) : null}
      </header>

      {conceptArt ? (
        <div className="material-art">
          <ConceptArtFigure art={conceptArt} sizes="(max-width: 1180px) 100vw, 820px" />
        </div>
      ) : null}

      <div className="reading-layout">
        <div className="reading-main">
          {toc.length > 1 ? (
            <details
              className="mobile-toc"
              open={tocOpen}
              onToggle={(event) => setTocOpen(event.currentTarget.open)}
            >
              <summary>Содержание материала</summary>
              <Toc
                items={toc}
                activeId={activeId}
                onSelect={(id) => {
                  selectSection(id)
                  setTocOpen(false)
                }}
              />
            </details>
          ) : null}

          {effectiveStatus === 'loading' ? (
            <p className="load-state" role="status">
              Загружаю материал…
            </p>
          ) : null}

          {effectiveStatus === 'error' ? (
            <section className="load-error" role="alert">
              <h2>Материал не загрузился</h2>
              <p>Причина: {loadState.error || 'файл материала недоступен'}.</p>
              <div className="error-panel__actions">
                <button
                  type="button"
                  className="button"
                  onClick={() => setRetry((value) => value + 1)}
                >
                  Повторить
                </button>
                <a className="button button--ghost" href={shelfHref()}>
                  На полку
                </a>
              </div>
            </section>
          ) : null}

          {content ? (
            <>
              <div
                ref={articleRef}
                className="prose"
                onClick={(event) => {
                  const target = event.target
                  if (!(target instanceof Element)) return
                  const button = target.closest<HTMLButtonElement>('button[data-lightbox]')
                  if (!button) return
                  const src = button.dataset['src']
                  if (!src) return
                  open({
                    src,
                    fullSrc: src,
                    caption: button.dataset['caption'] ?? '',
                    alt: button.dataset['alt'] ?? '',
                    kind: button.dataset['kind'] === 'concept' ? 'concept' : 'scheme',
                    width: Number(button.dataset['width']) || 0,
                    height: Number(button.dataset['height']) || 0,
                  })
                }}
                dangerouslySetInnerHTML={{ __html: content.html }}
              />
              <nav className="pager" aria-label="Соседние материалы">
                {adjacent.previous ? (
                  <a
                    className="pager__link pager__link--prev"
                    href={materialHref(adjacent.previous.number)}
                  >
                    <ArrowLeft size={14} aria-hidden="true" />
                    <span>
                      <span className="pager__label">Предыдущий</span>
                      <span className="pager__title">{adjacent.previous.title}</span>
                    </span>
                  </a>
                ) : (
                  <span />
                )}
                {adjacent.next ? (
                  <a
                    className="pager__link pager__link--next"
                    href={materialHref(adjacent.next.number)}
                  >
                    <span>
                      <span className="pager__label">Следующий</span>
                      <span className="pager__title">{adjacent.next.title}</span>
                    </span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </a>
                ) : (
                  <span />
                )}
              </nav>
            </>
          ) : null}
        </div>

        {toc.length > 1 ? (
          <aside className="reading-aside" aria-label="Содержание материала">
            <p className="label">В этом материале</p>
            <Toc items={toc} activeId={activeId} onSelect={selectSection} />
          </aside>
        ) : null}
      </div>
    </article>
  )
}
