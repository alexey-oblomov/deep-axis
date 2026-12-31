import {
  countLabel,
  formatDepthRange,
  formatMaterialNumber,
  formatNumber,
  MATERIAL_FORMS,
  pluralRu,
  SCHEME_FORMS,
} from '../../domain/format'
import { galleryHref, materialHref, shelfHref, themeHref } from '../../domain/route'
import { getConceptArtForMaterial, getMaterial, library } from '../../data/library'
import type { ConceptArt, MaterialMeta } from '../../domain/types'
import { useLightbox } from '../../ui/Lightbox'
import { conceptArtLightboxItem } from '../../ui/lightboxItem'
import { ConceptArtFigure, ConceptArtImage, SchemeCard } from '../../ui/Media'

const MESA_BIG_FORMS = ['большая Меза', 'большие Мезы', 'больших Мез'] as const
const MESA_SMALL_FORMS = ['малая Меза', 'малые Мезы', 'малых Мез'] as const
const THEME_FORMS = ['тема', 'темы', 'тем'] as const

function stat(value: string, label: string) {
  return { value, label }
}

function WorldCard({
  art,
  material,
  kicker,
}: {
  art: ConceptArt
  material: MaterialMeta
  kicker: string
}) {
  const { open } = useLightbox()
  return (
    <article className="world-card">
      <button
        type="button"
        className="media-button world-card__media"
        onClick={() => open(conceptArtLightboxItem(art))}
        aria-label={`Открыть концепт-арт: ${art.title}`}
      >
        <ConceptArtImage
          art={art}
          sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 560px"
          loading="lazy"
        />
        <span className="figure__hint">Увеличить</span>
      </button>
      <div className="world-card__body">
        <p className="label world-card__kicker">{kicker}</p>
        <h3>
          <a href={materialHref(material.number)}>{art.title}</a>
        </h3>
        <p className="world-card__summary">{material.summary}</p>
        <a className="text-link world-card__link" href={materialHref(material.number)}>
          Открыть материал {formatMaterialNumber(material.number)}
        </a>
      </div>
    </article>
  )
}

export function HomePage() {
  const { world, stats, volumes, routes } = library
  const heroArt = library.conceptArt.find((art) => art.id === 'v-01') ?? library.conceptArt[0]
  const mainScheme =
    library.schemes.find((scheme) => scheme.assetPath.endsWith('/схема_мез.svg')) ??
    library.schemes[0]

  const worldCards = [
    { number: 9, kicker: 'столица' },
    { number: 10, kicker: 'сад' },
    { number: 11, kicker: 'кузня' },
    { number: 16, kicker: 'резерв' },
  ].flatMap(({ number, kicker }) => {
    const material = getMaterial(number)
    const art = material ? getConceptArtForMaterial(material) : undefined
    return material && art ? [{ material, art, kicker }] : []
  })

  const bigMesas = world.rules.bigMesas
  const smallMesas = world.rules.smallMesas
  const depth = formatDepthRange(world.rules.livingDepthMinKm, world.rules.livingDepthMaxKm)
  const worldStats = [
    stat(formatNumber(bigMesas), pluralRu(bigMesas, MESA_BIG_FORMS)),
    stat(formatNumber(smallMesas), pluralRu(smallMesas, MESA_SMALL_FORMS)),
    stat(depth, 'жилая глубина'),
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
          <p className="eyebrow">вымышленный мир · планета Керн</p>
          <h1 id="page-title" tabIndex={-1}>
            {world.name}
          </h1>
          <p className="hero__lead">
            Глубинный узел Организации на планете Керн. Цивилизация, которая решила, что небо —
            слишком ненадёжная крыша, и ушла вниз, на {depth}. Здесь{' '}
            {countLabel(bigMesas, MESA_BIG_FORMS)}, {countLabel(smallMesas, MESA_SMALL_FORMS)},
            Венец на орбите и тайный сектор «Ветвь».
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

      <section className="about" aria-labelledby="about-title">
        <div className="about__copy">
          <p className="eyebrow">о проекте</p>
          <h2 id="about-title">Что это</h2>
          <p className="about__lead">
            «ОСЬ» — вымышленный мир, собранный как корпус текстов: концепт, инженерные анатомии, быт
            и история. Это не игра и не роман. Здесь описывают планету-машину, её города, власть,
            повседневность и людей, которые в них живут.
          </p>
          <p>
            Материалы идут от общего устройства к деталям: от планеты и Организации — к большим
            Мезам, их контурам, быту и истории строительства. Можно читать подряд, по маршрутам или
            с любого места.
          </p>
          <div className="about__actions">
            <a className="text-link" href={shelfHref()}>
              Открыть полку — {countLabel(stats.materials, MATERIAL_FORMS)}
            </a>
            <a className="text-link" href={galleryHref()}>
              Все иллюстрации
            </a>
          </div>
        </div>
        <blockquote className="about__quote">
          «Мы держим небо, стоя на дне.»
          <cite>девиз Дома Арден</cite>
        </blockquote>
      </section>

      <section className="section" aria-labelledby="world-title">
        <div className="section__head">
          <div>
            <p className="eyebrow">мир в четырёх образах</p>
            <h2 id="world-title">Что здесь можно увидеть</h2>
          </div>
          <p className="section__note">
            Четыре кадра: столица, сад, кузня и последний резерв. Это не канон, а визуальный
            ориентир.
          </p>
        </div>
        <div className="world-grid">
          {worldCards.map(({ art, material, kicker }) => (
            <WorldCard key={material.number} art={art} material={material} kicker={kicker} />
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="structure-title">
        <div className="section__head">
          <div>
            <p className="eyebrow">разрез</p>
            <h2 id="structure-title">Как устроена ОСЬ</h2>
          </div>
          <p className="section__note">
            Венец на орбите, Покров на поверхности, стволы и жилы, Мезы и Корни до ядра.
          </p>
        </div>
        <div className="structure">
          <p className="structure__text">
            ОСЬ — не подземелье и не бункер. Это планета-машина: сверху орбитальный Венец, под ним
            Покров, внутри — стволы, жилы, {countLabel(bigMesas, MESA_BIG_FORMS)} и{' '}
            {countLabel(smallMesas, MESA_SMALL_FORMS)}, а внизу — Корни. Набросок показывает, как
            всё это держится вместе; точные числа и связи — в карте Мез.
          </p>
          {mainScheme ? (
            <div className="structure__scheme">
              <SchemeCard scheme={mainScheme} />
            </div>
          ) : null}
          <div className="structure__actions">
            <a className="button button--ghost" href={materialHref(5)}>
              Читать карту Мез
            </a>
            <a className="text-link" href={materialHref(1)}>
              Основной концепт
            </a>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="routes-title">
        <div className="section__head">
          <div>
            <p className="eyebrow">как войти в корпус</p>
            <h2 id="routes-title">С чего начать</h2>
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

      <section className="section" aria-labelledby="themes-title">
        <div className="section__head">
          <div>
            <p className="eyebrow">библиотека</p>
            <h2 id="themes-title">Темы</h2>
          </div>
          <p className="section__note">
            {countLabel(stats.volumes, THEME_FORMS)}. Внутри — материалы, схемы и подробности.{' '}
            <a href={shelfHref()}>Вся полка</a>
          </p>
        </div>
        <div className="theme-grid">
          {volumes.map((volume) => (
            <a key={volume.code} className="theme-card" href={themeHref(volume.code)}>
              <span className="theme-card__head">
                <span className="theme-card__code">{volume.code}</span>
                <span className="theme-card__title">{volume.title}</span>
              </span>
              <span className="theme-card__desc">{volume.description}</span>
              <span className="theme-card__count">
                {countLabel(volume.materialCount, MATERIAL_FORMS)}
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="home-coda" aria-labelledby="coda-title">
        <div>
          <p className="eyebrow">дальше</p>
          <h2 id="coda-title">Читать можно с любого места</h2>
          <p>
            Начни с концепта, открой полку или посмотри все иллюстрации. Подробности уже внутри
            материалов.
          </p>
        </div>
        <div className="home-coda__actions">
          <a className="button button--primary" href={shelfHref()}>
            Все материалы
          </a>
          <a className="button button--ghost" href={galleryHref()}>
            Иллюстрации
          </a>
        </div>
      </section>
    </div>
  )
}
