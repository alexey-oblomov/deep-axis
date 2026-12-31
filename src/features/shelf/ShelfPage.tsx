import { getMaterialsOfVolume, library } from '../../data/library'
import {
  countLabel,
  formatMinutes,
  MATERIAL_FORMS,
  SCHEME_FORMS,
  SECTION_FORMS,
} from '../../domain/format'
import { materialHref, themeHref } from '../../domain/route'

export function ShelfPage() {
  const { stats, volumes } = library

  return (
    <div className="shelf-page">
      <header className="page-head">
        <p className="eyebrow">вся библиотека</p>
        <h1 id="page-title" tabIndex={-1}>
          Полка
        </h1>
        <p className="page-head__lead">
          Все темы и материалы в порядке чтения. Здесь — полный указатель, чтобы вернуться к нужному
          месту или выбрать следующее.
        </p>
        <p className="page-head__meta">
          {countLabel(stats.volumes, ['том', 'тома', 'томов'])} ·{' '}
          {countLabel(stats.materials, MATERIAL_FORMS)} ·{' '}
          {countLabel(stats.sections, SECTION_FORMS)} · {countLabel(stats.schemes, SCHEME_FORMS)}
        </p>
      </header>

      <div className="shelf">
        {volumes.map((volume) => {
          const materials = getMaterialsOfVolume(volume)
          return (
            <article key={volume.code} id={`volume-${volume.code}`} className="volume">
              <div className="volume__head">
                <span className="volume__code">{volume.code}</span>
                <div className="volume__intro">
                  <h2>
                    <a href={themeHref(volume.code)}>{volume.title}</a>
                  </h2>
                  <p>{volume.description}</p>
                </div>
                <p className="volume__meta">
                  {countLabel(volume.materialCount, MATERIAL_FORMS)}
                  {volume.schemeCount > 0
                    ? ` · ${countLabel(volume.schemeCount, SCHEME_FORMS)}`
                    : ''}
                </p>
              </div>
              <ol className="material-rows">
                {materials.map((material) => (
                  <li key={material.number}>
                    <a className="material-row" href={materialHref(material.number)}>
                      <span className="material-row__num">
                        {String(material.number).padStart(3, '0')}
                      </span>
                      <span className="material-row__body">
                        <span className="material-row__title">{material.title}</span>
                        <span className="material-row__summary">{material.summary}</span>
                        <span className="material-row__meta">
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
              </ol>
            </article>
          )
        })}
      </div>
    </div>
  )
}
