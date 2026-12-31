import { getSchemesOfVolume, library } from '../../data/library'
import { countLabel, SCHEME_FORMS } from '../../domain/format'
import { themeHref } from '../../domain/route'
import { ConceptArtCard, SchemeCard } from '../../ui/Media'

export function GalleryPage() {
  const volumesWithSchemes = library.volumes
    .map((volume) => ({ volume, schemes: getSchemesOfVolume(volume.code) }))
    .filter((group) => group.schemes.length > 0)

  return (
    <div className="gallery-page">
      <header className="page-head">
        <p className="eyebrow">изображения</p>
        <h1 id="page-title" tabIndex={-1}>
          Иллюстрации
        </h1>
        <p className="page-head__lead">
          Концепт-арты показывают масштаб и настроение, но не являются каноном. Схемы — рабочие
          наброски и инженерные разрезы; они лежат в материалах и здесь собраны для быстрого
          просмотра.
        </p>
        <p className="page-head__meta">
          {countLabel(library.stats.conceptArt, ['концепт-арт', 'концепт-арта', 'концепт-артов'])} ·{' '}
          {countLabel(library.stats.schemes, SCHEME_FORMS)}
        </p>
      </header>

      <section className="section" aria-labelledby="gallery-art-title">
        <div className="section__head">
          <div>
            <p className="eyebrow">визуальный ориентир</p>
            <h2 id="gallery-art-title">Концепт-арты</h2>
          </div>
          <p className="section__note">Девять кадров. Не канон: только попытка увидеть мир.</p>
        </div>
        <div className="art-grid">
          {library.conceptArt.map((art) => (
            <ConceptArtCard key={art.id} art={art} />
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="gallery-schemes-title">
        <div className="section__head">
          <div>
            <p className="eyebrow">чертежи и разрезы</p>
            <h2 id="gallery-schemes-title">Схемы</h2>
          </div>
          <p className="section__note">
            {countLabel(library.stats.schemes, SCHEME_FORMS)} по томам. Нажми на схему, чтобы
            открыть её целиком.
          </p>
        </div>
        <div className="scheme-groups">
          {volumesWithSchemes.map(({ volume, schemes }) => (
            <section
              key={volume.code}
              id={`schemes-${volume.code}`}
              className="scheme-group"
              aria-labelledby={`schemes-title-${volume.code}`}
            >
              <div className="scheme-group__head">
                <div>
                  <p className="eyebrow">Том {volume.code}</p>
                  <h3 id={`schemes-title-${volume.code}`}>
                    <a href={themeHref(volume.code)}>{volume.title}</a>
                  </h3>
                </div>
                <p className="scheme-group__count">{countLabel(schemes.length, SCHEME_FORMS)}</p>
              </div>
              <div className="scheme-grid">
                {schemes.map((scheme) => (
                  <SchemeCard key={scheme.id} scheme={scheme} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </section>
    </div>
  )
}
