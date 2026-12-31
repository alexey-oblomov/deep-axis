import { useCallback, useEffect, useRef, useState } from 'react'
import { Menu, Search } from 'lucide-react'
import { getMaterial, getVolume, library } from '../data/library'
import { countLabel, CONCEPT_FORMS, MATERIAL_FORMS, SCHEME_FORMS } from '../domain/format'
import { routeKey, type Route } from '../domain/route'
import { GalleryPage } from '../features/gallery/GalleryPage'
import { HomePage } from '../features/home/HomePage'
import { MaterialPage } from '../features/material/MaterialPage'
import { NotFoundPage } from '../features/not-found/NotFoundPage'
import { SearchPage } from '../features/search/SearchPage'
import { ShelfPage } from '../features/shelf/ShelfPage'
import { ThemePage } from '../features/theme/ThemePage'
import { LightboxProvider } from '../ui/Lightbox'
import { ErrorBoundary } from './ErrorBoundary'
import { MobileNav } from './MobileNav'
import { SearchDialog } from './SearchDialog'
import { Sidebar } from './Sidebar'
import { useHashRoute } from './useHashRoute'

function pageTitle(route: Route): string {
  switch (route.name) {
    case 'home':
      return 'ОСЬ — глубинный узел Организации'
    case 'shelf':
      return 'Полка — ОСЬ'
    case 'gallery':
      return 'Иллюстрации — ОСЬ'
    case 'theme': {
      const volume = getVolume(route.volumeCode)
      return volume ? `${volume.title} — ОСЬ` : 'Том не найден — ОСЬ'
    }
    case 'material': {
      const material = getMaterial(route.number)
      if (!material) return 'Материал не найден — ОСЬ'
      return material.title.includes('ОСЬ') ? material.title : `${material.title} — ОСЬ`
    }
    case 'search':
      return route.query ? `Поиск: ${route.query} — ОСЬ` : 'Поиск — ОСЬ'
    case 'not-found':
      return 'Страница не найдена — ОСЬ'
  }
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

function routeView(route: Route) {
  switch (route.name) {
    case 'home':
      return <HomePage />
    case 'shelf':
      return <ShelfPage />
    case 'gallery':
      return <GalleryPage />
    case 'theme':
      return <ThemePage volumeCode={route.volumeCode} />
    case 'material':
      return <MaterialPage number={route.number} at={route.at} />
    case 'search':
      return <SearchPage query={route.query} />
    case 'not-found':
      return <NotFoundPage path={route.path} />
  }
}

export function App() {
  const route = useHashRoute()
  const [navOpen, setNavOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const previousKey = useRef(routeKey(route))
  const currentKey = routeKey(route)
  const title = pageTitle(route)
  const closeNav = useCallback(() => setNavOpen(false), [])
  const closeSearch = useCallback(() => setSearchOpen(false), [])

  useEffect(() => {
    const changed = previousKey.current !== currentKey
    previousKey.current = currentKey
    document.title = title
    setAnnouncement(title)
    if (!changed) return
    if (!(route.name === 'material' && route.at)) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }
    const frame = window.requestAnimationFrame(() => {
      const heading = document.getElementById('page-title')
      heading?.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [currentKey, route, title])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
        return
      }
      if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (isEditableTarget(event.target)) return
        event.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  const searchQuery = route.name === 'search' ? route.query : ''

  return (
    <LightboxProvider>
      <a className="skip-link" href="#main-content">
        К содержанию
      </a>
      <header className="topbar">
        <button
          type="button"
          className="icon-button topbar__menu"
          aria-label="Открыть содержание"
          onClick={() => setNavOpen(true)}
        >
          <Menu size={18} aria-hidden="true" />
        </button>
        <a className="brand" href="#/" aria-label="ОСЬ — на главную">
          <span className="brand__name">ОСЬ</span>
          <span className="brand__sub">глубинный архив</span>
        </a>
        <div className="topbar__spacer" />
        <button
          type="button"
          className="topbar__search"
          onClick={() => setSearchOpen(true)}
          aria-label="Открыть поиск по корпусу"
          aria-keyshortcuts="/ Control+K"
        >
          <Search size={14} aria-hidden="true" />
          <span>Поиск</span>
          <kbd>/</kbd>
        </button>
      </header>

      <div className="app-shell">
        <aside className="desktop-sidebar">
          <Sidebar route={route} />
        </aside>
        <main id="main-content" tabIndex={-1} className="page">
          <ErrorBoundary resetKey={currentKey}>{routeView(route)}</ErrorBoundary>
        </main>
      </div>

      <footer className="site-footer">
        <span>ОСЬ · читатель корпуса</span>
        <span>
          {countLabel(library.stats.materials, MATERIAL_FORMS)} ·{' '}
          {countLabel(library.stats.schemes, SCHEME_FORMS)} ·{' '}
          {countLabel(library.stats.conceptArt, CONCEPT_FORMS)}
        </span>
      </footer>

      <MobileNav open={navOpen} onClose={closeNav} route={route} />
      <SearchDialog open={searchOpen} onClose={closeSearch} initialQuery={searchQuery} />
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>
    </LightboxProvider>
  )
}
