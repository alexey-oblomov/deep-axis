import {
  countLabel,
  formatDepthRange,
  formatMinutes,
  formatNumber,
  MATERIAL_FORMS,
  pluralRu,
  SCHEME_FORMS,
  SECTION_FORMS,
} from '../../domain/format'
import { galleryHref, materialHref, themeHref } from '../../domain/route'
import { getMaterialsOfVolume, library } from '../../data/library'
import { ConceptArtCard, ConceptArtFigure } from '../../ui/Media'

const MESA_BIG_FORMS = ['большая Меза', 'большие Мезы', 'больших Мез'] as const
const MESA_SMALL_FORMS = ['малая Меза', 'малые Мезы', 'малых Мез'] as const

function stat(value: string, label: string) {
  return { value, label }
}

export function HomePage() {
  const { world, stats, volumes, routes } = library
  const heroArt = library.conceptArt.find((art) => art.id === 'v-01') ?? library.conceptArt[0]
  const bigMesas = world.rules.bigMesas
  const smallMesas = world.rules.smallMesas
  const worldStats = [
    stat(formatNumber(bigMesas), pluralRu(bigMesas, MESA_BIG_FORMS)),
    stat(formatNumber(smallMesas), pluralRu(smallMesas, MESA_SMALL_FORMS)),
    stat(
      formatDepthRange(world.rules.livingDepthMinKm, world.rules.livingDepthMaxKm),
      'жилая глубина',
    ),
    world.population === null
      ? stat('—', 'население неизвестно')
      : stat(formatNumber(world.population), 'человек'),
    stat(formatNumber(stats.materials), pluralRu(stats.materials, MATERIAL_FORMS)),
    stat(formatNumber(stats.schemes), pluralRu(stats.schemes, SCHEME_FORMS)),
  ]

  return (
    <div className="home">
      <section className="hero" aria-labelledby="page-title">
        <div className="hero__copy">
          <p className="eyebrow">мир · планета Керн</p>
          <h1 id="page-title" tabIndex={-1}>
            {world.name}
          </h1>
          <p className="hero__lead">{world.description}</p>
          <p className="hero__note">
            Корпус мира: {countLabel(stats.materials, MATERIAL_FORMS)} в{' '}
            {countLabel(stats.volumes, ['томе', 'томах', 'томах'])}. Текст идёт от общего устройства
            к Мезам, быту и истории.
          </p>
          <div className="hero__actions">
            <a className="button button--primary" href={materialHref(1)}>
              Начать с концепта
            </a>
            <a className="button button--ghost" href={galleryHref()}>
              Смотреть иллюстрации
            </a>
          </div>
        </div>
        <div className="hero__visual">
          {heroArt ? (
            <ConceptArtFigure
              art={heroArt}
              sizes="(max-width: 1080px) 100vw, 620px"
              loading="eager"
            />
          ) : null}
        </div>
      </section>

      <section className="stats-section" aria-label="Мир в числах">
        <dl className="stat-grid">
          {worldStats.map((item) => (
            <div key={item.label} className="stat">
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="section" aria-labelledby="routes-title">
        <div className="section__head">
          <div>
            <p className="eyebrow">как войти в корпус</p>
            <h2 id="routes-title">Маршруты чтения</h2>
          </div>
          <p className="section__note">
            Пять способов пройти материал. Маршруты ведут в тексты, а не заменяют их.
          </p>
        </div>
        <ol className="route-list">
          {routes.map((route, index) => (
            <li key={route.id} className="route">
              <span className="route__index">{String(index + 1).padStart(2, '0')}</span>
              <div className="route__content">
                <h3>{route.title}</h3>
                <div className="route__body" dangerouslySetInnerHTML={{ __html: route.html }} />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="section" aria-labelledby="shelf-title">
        <div className="section__head">
          <div>
            <p className="eyebrow">библиотека</p>
            <h2 id="shelf-title">Полка</h2>
          </div>
          <p className="section__note">
            {countLabel(stats.volumes, ['том', 'тома', 'томов'])} ·{' '}
            {countLabel(stats.materials, MATERIAL_FORMS)} ·{' '}
            {countLabel(stats.sections, SECTION_FORMS)}. Материалы внутри тома идут в порядке
            чтения.
          </p>
        </div>
        <div className="shelf">
          {volumes.map((volume) => {
            const materials = getMaterialsOfVolume(volume)
            return (
              <article key={volume.code} id={`volume-${volume.code}`} className="volume">
                <div className="volume__head">
                  <span className="volume__code">{volume.code}</span>
                  <div className="volume__intro">
                    <h3>
                      <a href={themeHref(volume.code)}>{volume.title}</a>
                    </h3>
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
      </section>

      <section className="section" aria-labelledby="art-title">
        <div className="section__head">
          <div>
            <p className="eyebrow">визуальный ориентир</p>
            <h2 id="art-title">Концепт-арты</h2>
          </div>
          <p className="section__note">
            Девять кадров. Это не канон, а попытка увидеть масштаб.{' '}
            <a href={galleryHref()}>Все иллюстрации</a>
          </p>
        </div>
        <div className="art-grid">
          {library.conceptArt.map((art) => (
            <ConceptArtCard key={art.id} art={art} />
          ))}
        </div>
      </section>
    </div>
  )
}
