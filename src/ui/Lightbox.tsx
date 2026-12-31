import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { mediaUrl } from '../lib/asset'
import { useDialog } from '../lib/useDialog'
import type { LightboxItem } from './lightboxItem'

interface LightboxContextValue {
  open: (item: LightboxItem) => void
  close: () => void
}

const LightboxContext = createContext<LightboxContextValue | null>(null)

export function LightboxProvider({ children }: { children: ReactNode }) {
  const [item, setItem] = useState<LightboxItem | null>(null)
  const [failed, setFailed] = useState(false)
  const open = useCallback((value: LightboxItem) => {
    setFailed(false)
    setItem(value)
  }, [])
  const close = useCallback(() => setItem(null), [])
  const dialogRef = useDialog(item !== null, close)

  const value = useMemo(() => ({ open, close }), [open, close])

  return (
    <LightboxContext.Provider value={value}>
      {children}
      <dialog
        ref={dialogRef}
        className="lightbox"
        aria-labelledby="lightbox-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) close()
        }}
      >
        {item ? (
          <div className="lightbox__inner">
            <div className="lightbox__bar">
              <div>
                <p className="label lightbox__kind">
                  {item.kind === 'scheme' ? 'Схема' : 'Концепт-арт · не канон'}
                </p>
                <h2 id="lightbox-title">{item.caption}</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={close}
                aria-label="Закрыть просмотр"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="lightbox__stage">
              {failed ? (
                <p className="image-fallback" role="img" aria-label={item.alt}>
                  Изображение не загрузилось
                </p>
              ) : (
                <img
                  src={mediaUrl(item.fullSrc)}
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  decoding="async"
                  onError={() => setFailed(true)}
                />
              )}
            </div>
            <div className="lightbox__foot">
              <span>{item.alt}</span>
              <a
                className="text-link"
                href={mediaUrl(item.fullSrc)}
                target="_blank"
                rel="noreferrer"
              >
                Открыть файл
              </a>
            </div>
          </div>
        ) : null}
      </dialog>
    </LightboxContext.Provider>
  )
}

export function useLightbox(): LightboxContextValue {
  const value = useContext(LightboxContext)
  if (!value) throw new Error('useLightbox используется вне LightboxProvider')
  return value
}
