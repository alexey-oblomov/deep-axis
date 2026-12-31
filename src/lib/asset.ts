/** Абсолютный URL медиа относительно base приложения (GitHub Pages — подпапка). */
export function mediaUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/'
  return `${base}${path.replace(/^\/+/u, '')}`
}

export function imageSources(sources: readonly { width: number; src: string }[]): string {
  return sources.map((source) => `${mediaUrl(source.src)} ${source.width}w`).join(', ')
}
