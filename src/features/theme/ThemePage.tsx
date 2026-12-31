import { getMaterialsOfVolume, getSchemesOfVolume, getVolume } from '../../data/library'
import {
  countLabel,
  formatMinutes,
  MATERIAL_FORMS,
  SCHEME_FORMS,
  SECTION_FORMS,
} from '../../domain/format'
import { materialHref, shelfHref, themeHref } from '../../domain/route'
import { SchemeCard } from '../../ui/Media'
import { NotFoundPage } from '../not-found/NotFoundPage'

export function ThemePage({ volumeCode }: { volumeCode: string }) {
  const volume = getVolume(volumeCode)
  if (!volume) return <NotFoundPage path={themeHref(volumeCode)} />

  const materials = getMaterialsOfVolume(volume)
  const schemes = getSchemesOfVolume(volume.code)

  return (
    <div className="theme-page">
      <nav className="breadcrumbs" aria-label="Хлебные крошки">
        <a href={shelfHref()}>Полка</a>
        <span aria-hidden="true">/</span>
        <span>Том {volume.code}</span>
      </nav>

      <header className="page-head">
        <p className="eyebrow">Том {volume.code}</p>
        <h1 id="page-title" tabIndex={-1}>
          {volume.title}
        </h1>
        <p className="page-head__lead">{volume.description}</p>
        <p className="page-head__meta">
          {countLabel(volume.materialCount, MATERIAL_FORMS)} ·{' '}
          {countLabel(schemes.length, SCHEME_FORMS)}
        </p>
      </header>

      <section className="section" aria-labelledby="theme-materials-title">
        <div className="section__head">
          <div>
            <p className="eyebrow">состав тома</p>
            <h2 id="theme-materials-title">Материалы</h2>
          </div>
          <p className="section__note">Идут в порядке чтения. Заголовок ведёт в полный текст.</p>
        </div>
        <ul className="material-cards">
          {materials.map((material) => (
            <li key={material.number}>
              <a className="material-card" href={materialHref(material.number)}>
                <span className="material-card__num">
                  {String(material.number).padStart(3, '0')}
                </span>
                <span className="material-card__body">
                  <span className="material-card__type">
                    {material.type} · {material.status}
                  </span>
                  <span className="material-card__title">{material.title}</span>
                  <span className="material-card__summary">{material.summary}</span>
                  <span className="material-card__meta">
                    {countLabel(material.sectionCount, SECTION_FORMS)}
                    {material.figureCount > 0
                      ? ` · ${countLabel(material.figureCount, SCHEME_FORMS)}`
                      : ''}{' '}
                    · {formatMinutes(material.readingMinutes)}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="theme-schemes-title">
        <div className="section__head">
          <div>
            <p className="eyebrow">чертежи и разрезы</p>
            <h2 id="theme-schemes-title">Схемы тома</h2>
          </div>
          <p className="section__note">
            {schemes.length > 0
              ? `${countLabel(schemes.length, SCHEME_FORMS)} встроены в материалы. Здесь — обзор.`
              : 'В этом томе нет схем: он держится на тексте.'}
          </p>
        </div>
        {schemes.length > 0 ? (
          <div className="scheme-grid">
            {schemes.map((scheme) => (
              <SchemeCard key={scheme.id} scheme={scheme} />
            ))}
          </div>
        ) : (
          <p className="empty-state">Схем нет.</p>
        )}
      </section>
    </div>
  )
}
