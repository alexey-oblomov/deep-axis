export type Route =
  | { name: 'home' }
  | { name: 'shelf' }
  | { name: 'theme'; volumeCode: string }
  | { name: 'material'; number: number; at: string | null }
  | { name: 'search'; query: string }
  | { name: 'gallery' }
  | { name: 'not-found'; path: string }

export function materialHref(number: number, at?: string | null): string {
  const base = `#/material/${String(number)}`
  return at ? `${base}?at=${encodeURIComponent(at)}` : base
}

export function themeHref(volumeCode: string): string {
  return `#/theme/${encodeURIComponent(volumeCode)}`
}

export function searchHref(query: string): string {
  const normalized = query.trim()
  return normalized ? `#/search?q=${encodeURIComponent(normalized)}` : '#/search'
}

export function galleryHref(): string {
  return '#/gallery'
}

export function shelfHref(): string {
  return '#/shelf'
}

/**
 * Разбирает hash приложения. `null` — это не маршрут (например, переход
 * по skip-link `#main-content`); такой hash не должен менять экран.
 */
export function parseHash(hash: string): Route | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash
  if (!raw) return { name: 'home' }
  if (!raw.startsWith('/')) return null
  const [pathPart, queryPart = ''] = raw.split('?', 2)
  const pathname = pathPart || '/'
  const query = new URLSearchParams(queryPart)

  if (pathname === '/') return { name: 'home' }
  if (pathname === '/shelf') return { name: 'shelf' }
  if (pathname === '/gallery') return { name: 'gallery' }
  if (pathname === '/search') return { name: 'search', query: query.get('q') ?? '' }

  const theme = /^\/theme\/([^/]+)$/u.exec(pathname)
  if (theme?.[1]) {
    try {
      return { name: 'theme', volumeCode: decodeURIComponent(theme[1]) }
    } catch {
      return { name: 'not-found', path: pathname }
    }
  }

  const material = /^\/material\/(\d+)$/u.exec(pathname)
  if (material?.[1]) {
    const number = Number(material[1])
    if (!Number.isSafeInteger(number) || number < 1) {
      return { name: 'not-found', path: pathname }
    }
    return { name: 'material', number, at: query.get('at') }
  }

  return { name: 'not-found', path: pathname }
}

export function routeKey(route: Route): string {
  switch (route.name) {
    case 'home':
      return 'home'
    case 'shelf':
      return 'shelf'
    case 'gallery':
      return 'gallery'
    case 'theme':
      return `theme:${route.volumeCode}`
    case 'material':
      return `material:${String(route.number)}:${route.at ?? ''}`
    case 'search':
      return `search:${route.query}`
    case 'not-found':
      return `not-found:${route.path}`
  }
}
