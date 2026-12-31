import { useEffect, useState } from 'react'
import { parseHash, type Route } from '../domain/route'

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(
    () => parseHash(window.location.hash) ?? { name: 'home' },
  )

  useEffect(() => {
    const handleHashChange = () => {
      const next = parseHash(window.location.hash)
      if (next) setRoute(next)
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  return route
}
