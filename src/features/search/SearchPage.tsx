import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Search } from 'lucide-react'
import { library } from '../../data/library'
import { loadSearchIndex } from '../../data/loadMaterial'
import { countLabel, formatMaterialNumber, RESULT_FORMS } from '../../domain/format'
import { searchHref, shelfHref } from '../../domain/route'
import {
  highlightText,
  queryTerms,
  searchContent,
  searchResultHref,
  SEARCH_LIMIT,
} from '../../domain/search'
import type { SearchIndex } from '../../domain/types'

const SUGGESTIONS = ['Кокон', 'Венец', 'Тишина', 'Порог', 'Складская матрица'] as const

export function SearchPage({ query }: { query: string }) {
  const [draft, setDraft] = useState(query)
  const [index, setIndex] = useState<SearchIndex | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    setDraft(query)
  }, [query])

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    setError('')
    loadSearchIndex()
      .then((value) => {
        if (cancelled) return
        setIndex(value)
        setStatus('ready')
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setStatus('error')
        setError(reason instanceof Error ? reason.message : String(reason))
      })
    return () => {
      cancelled = true
    }
  }, [retry])

  const terms = useMemo(() => queryTerms(query), [query])
  const response = useMemo(
    () =>
      index && query.trim() ? searchContent(index, library, query) : { results: [], total: 0 },
    [index, query],
  )
  const results = response.results

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    window.location.hash = searchHref(draft)
  }

  return (
    <div className="search-page">
      <header className="page-head">
        <p className="eyebrow">поиск по корпусу</p>
        <h1 id="page-title" tabIndex={-1}>
          Поиск
        </h1>
        <p className="page-head__lead">
          Ищет по прозе, заголовкам, тегам и аннотациям. Найденный раздел открывается в тексте.
        </p>
        <form className="search-form" role="search" onSubmit={submit}>
          <label className="sr-only" htmlFor="search-page-input">
            Слово, имя или раздел
          </label>
          <input
            id="search-page-input"
            name="q"
            type="search"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Слово, имя или раздел"
            autoComplete="off"
          />
          <button type="submit" className="button button--primary">
            <Search size={14} aria-hidden="true" />
            Найти
          </button>
        </form>
      </header>

      {status === 'error' ? (
        <section className="load-error" role="alert">
          <h2>Поиск не загрузился</h2>
          <p>Причина: {error || 'индекс недоступен'}.</p>
          <div className="error-panel__actions">
            <button type="button" className="button" onClick={() => setRetry((value) => value + 1)}>
              Повторить
            </button>
            <a className="button button--ghost" href={shelfHref()}>
              На полку
            </a>
          </div>
        </section>
      ) : null}

      {status === 'loading' && query.trim() ? (
        <p className="load-state" role="status">
          Загружаю поисковый индекс…
        </p>
      ) : null}

      {!query.trim() ? (
        <section className="section search-help" aria-labelledby="search-help-title">
          <h2 id="search-help-title">С чего начать</h2>
          <p>
            Введи одно слово или короткую фразу. Поиск не учитывает регистр; «е» и «ё» считает одной
            буквой.
          </p>
          <ul className="suggestion-list">
            {SUGGESTIONS.map((suggestion) => (
              <li key={suggestion}>
                <a className="chip" href={searchHref(suggestion)}>
                  {suggestion}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {query.trim() && status === 'ready' && index ? (
        <section className="section" aria-labelledby="search-results-title">
          <div className="section__head">
            <div>
              <p className="eyebrow">результаты</p>
              <h2 id="search-results-title">Что нашлось</h2>
            </div>
            <p className="section__note" role="status" aria-live="polite">
              {countLabel(response.total, RESULT_FORMS)} по запросу «{query}».
              {response.total > SEARCH_LIMIT
                ? ` Показаны первые ${SEARCH_LIMIT}; уточни запрос.`
                : ''}
            </p>
          </div>

          {results.length > 0 ? (
            <ol className="search-results">
              {results.map((result) => (
                <li key={`${result.materialNumber}-${result.sectionId}`}>
                  <a className="search-result" href={searchResultHref(result)}>
                    <span className="search-result__meta">
                      Том {result.volumeCode} · {result.volumeTitle} · материал{' '}
                      {formatMaterialNumber(result.materialNumber)}
                    </span>
                    <span className="search-result__title">{result.sectionTitle}</span>
                    <span className="search-result__material">{result.materialTitle}</span>
                    <span className="search-result__snippet">
                      {highlightText(result.snippet, terms).map((segment, segmentIndex) =>
                        segment.match ? (
                          <mark key={segmentIndex}>{segment.text}</mark>
                        ) : (
                          <span key={segmentIndex}>{segment.text}</span>
                        ),
                      )}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          ) : (
            <div className="empty-state">
              <p>По запросу «{query}» ничего не найдено. Попробуй одно слово или открой полку.</p>
              <a className="button button--ghost" href={shelfHref()}>
                На полку
              </a>
            </div>
          )}
        </section>
      ) : null}
    </div>
  )
}
