import { shelfHref } from '../../domain/route'

export function NotFoundPage({ path }: { path?: string }) {
  return (
    <section className="empty-page">
      <p className="eyebrow">404</p>
      <h1 id="page-title" tabIndex={-1}>
        Страница не найдена
      </h1>
      <p className="empty-page__text">
        {path
          ? `Адрес «${path}» не ведёт ни в том, ни в материал.`
          : 'Такого адреса в корпусе нет.'}
      </p>
      <a className="button button--primary" href={shelfHref()}>
        На полку
      </a>
    </section>
  )
}
