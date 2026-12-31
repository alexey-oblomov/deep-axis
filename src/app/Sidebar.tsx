import { useEffect, useState } from 'react'
import { ChevronRight, Compass, Images, Library } from 'lucide-react'
import { getMaterial, library } from '../data/library'
import type { Route } from '../domain/route'
import { galleryHref, materialHref, shelfHref, themeHref } from '../domain/route'
import { CONCEPT_FORMS, countLabel, formatMaterialNumber, MATERIAL_FORMS } from '../domain/format'

interface SidebarProps {
  route: Route
  onNavigate?: () => void
  idPrefix?: string
}

function activeVolumeCode(route: Route): string | null {
  if (route.name === 'theme') return route.volumeCode
  if (route.name === 'material') return getMaterial(route.number)?.volumeCode ?? null
  return null
}

export function Sidebar({ route, onNavigate, idPrefix = 'desktop' }: SidebarProps) {
  const active = activeVolumeCode(route)
  const [openCodes, setOpenCodes] = useState<ReadonlySet<string>>(
    () => new Set(active ? [active] : []),
  )

  useEffect(() => {
    if (!active) return
    setOpenCodes((current) => {
      if (current.has(active)) return current
      const next = new Set(current)
      next.add(active)
      return next
    })
  }, [active])

  const toggle = (code: string) => {
    setOpenCodes((current) => {
      const next = new Set(current)
      if (next.has(code)) next.delete(code)
      else next.add(code)
      return next
    })
  }

  return (
    <nav className="sidebar" aria-label="Содержание корпуса">
      <div className="sidebar__primary">
        <a
          className="sidebar-link"
          href="#/"
          aria-current={route.name === 'home' ? 'page' : undefined}
          onClick={onNavigate}
        >
          <Compass size={14} aria-hidden="true" />
          <span>Обзор</span>
        </a>
        <a
          className="sidebar-link"
          href={shelfHref()}
          aria-current={route.name === 'shelf' ? 'page' : undefined}
          onClick={onNavigate}
        >
          <Library size={14} aria-hidden="true" />
          <span>Полка</span>
        </a>
        <a
          className="sidebar-link"
          href={galleryHref()}
          aria-current={route.name === 'gallery' ? 'page' : undefined}
          aria-label={`Иллюстрации, ${countLabel(library.stats.conceptArt, CONCEPT_FORMS)}`}
          onClick={onNavigate}
        >
          <Images size={14} aria-hidden="true" />
          <span>Иллюстрации</span>
          <span className="sidebar-link__count">{library.stats.conceptArt}</span>
        </a>
      </div>

      <p className="sidebar__label">Темы · {library.volumes.length}</p>
      <ul className="theme-list">
        {library.volumes.map((volume) => {
          const open = openCodes.has(volume.code)
          const current = active === volume.code
          const listId = `${idPrefix}-theme-materials-${volume.code}`
          return (
            <li key={volume.code} className={current ? 'theme theme--current' : 'theme'}>
              <div className="theme-row">
                <button
                  type="button"
                  className="theme-row__toggle"
                  aria-expanded={open}
                  aria-controls={listId}
                  aria-label={`${open ? 'Скрыть' : 'Показать'} материалы тома «${volume.title}»`}
                  onClick={() => toggle(volume.code)}
                >
                  <ChevronRight size={13} aria-hidden="true" />
                </button>
                <a
                  className="theme-row__link"
                  href={themeHref(volume.code)}
                  aria-current={
                    route.name === 'theme' && route.volumeCode === volume.code ? 'page' : undefined
                  }
                  aria-label={`Том ${volume.code}, ${volume.title}, ${countLabel(volume.materialCount, MATERIAL_FORMS)}`}
                  onClick={onNavigate}
                >
                  <span className="theme-row__code">{volume.code}</span>
                  <span className="theme-row__title">{volume.title}</span>
                  <span className="theme-row__count">{volume.materialCount}</span>
                </a>
              </div>
              {open ? (
                <ul className="material-list" id={listId}>
                  {volume.materialNumbers.map((number) => {
                    const material = getMaterial(number)
                    if (!material) return null
                    return (
                      <li key={number}>
                        <a
                          className="material-link"
                          href={materialHref(number)}
                          aria-current={
                            route.name === 'material' && route.number === number
                              ? 'page'
                              : undefined
                          }
                          aria-label={`Материал ${formatMaterialNumber(number)}, ${material.title}`}
                          onClick={onNavigate}
                        >
                          <span className="material-link__num">{formatMaterialNumber(number)}</span>
                          <span className="material-link__title">{material.title}</span>
                        </a>
                      </li>
                    )
                  })}
                </ul>
              ) : null}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
