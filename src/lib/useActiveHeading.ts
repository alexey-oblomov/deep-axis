import { useEffect, useState } from 'react'

/**
 * Активный раздел для оглавления. Слушает прокрутку и выбирает последний
 * заголовок, который уже прошёл верхнюю границу чтения.
 */
export function useActiveHeading(ids: readonly string[], enabled: boolean) {
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled || ids.length === 0) {
      setActive(null)
      return
    }

    let frame = 0
    const update = () => {
      frame = 0
      let current: string | null = ids[0] ?? null
      for (const id of ids) {
        const element = document.getElementById(id)
        if (!element) continue
        const top = element.getBoundingClientRect().top
        if (top <= 140) current = id
        else break
      }
      setActive(current)
    }
    const schedule = () => {
      if (frame) return
      frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [enabled, ids])

  return [active, setActive] as const
}
