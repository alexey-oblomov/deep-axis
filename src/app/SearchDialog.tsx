import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Search, X } from 'lucide-react'
import { searchHref } from '../domain/route'
import { useDialog } from '../lib/useDialog'

interface SearchDialogProps {
  open: boolean
  onClose: () => void
  initialQuery: string
}

export function SearchDialog({ open, onClose, initialQuery }: SearchDialogProps) {
  const dialogRef = useDialog(open, onClose)
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState(initialQuery)

  useEffect(() => {
    if (!open) return
    setValue(initialQuery)
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0)
    return () => window.clearTimeout(timer)
  }, [open, initialQuery])

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const query = value.trim()
    onClose()
    window.location.hash = searchHref(query)
  }

  return (
    <dialog
      ref={dialogRef}
      className="search-dialog"
      aria-labelledby="search-dialog-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="search-dialog__inner">
        <div className="search-dialog__bar">
          <h2 id="search-dialog-title">Поиск по корпусу</h2>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Закрыть поиск"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <form className="search-form" role="search" onSubmit={submit}>
          <label className="sr-only" htmlFor="search-dialog-input">
            Слово, имя или раздел
          </label>
          <input
            ref={inputRef}
            id="search-dialog-input"
            name="q"
            type="search"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Слово, имя или раздел"
            autoComplete="off"
          />
          <button type="submit" className="button button--primary">
            <Search size={14} aria-hidden="true" />
            Найти
          </button>
        </form>
        <p className="search-dialog__hint">
          Enter — искать, Esc — закрыть. Ищет по тексту, заголовкам, тегам и аннотациям.
        </p>
      </div>
    </dialog>
  )
}
