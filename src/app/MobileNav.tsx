import { X } from 'lucide-react'
import { useDialog } from '../lib/useDialog'
import type { Route } from '../domain/route'
import { Sidebar } from './Sidebar'

interface MobileNavProps {
  open: boolean
  onClose: () => void
  route: Route
}

export function MobileNav({ open, onClose, route }: MobileNavProps) {
  const dialogRef = useDialog(open, onClose)
  return (
    <dialog
      ref={dialogRef}
      className="mobile-nav"
      aria-label="Содержание корпуса"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="mobile-nav__inner">
        <div className="mobile-nav__bar">
          <p className="label">Содержание</p>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Закрыть содержание"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <Sidebar route={route} onNavigate={onClose} idPrefix="mobile" />
      </div>
    </dialog>
  )
}
