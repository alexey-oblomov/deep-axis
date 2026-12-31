import test from 'node:test'
import assert from 'node:assert/strict'
import {
  parseAssetCaptions,
  parseFrontmatter,
  parseProjectDescription,
  parseRoutes,
  parseSvgInfo,
  parseVolumeMap,
  stripBom,
} from '../../scripts/lib/parse.mjs'
import {
  capitalizeFirst,
  escapeHtml,
  renderMaterialBody,
  renderRouteHtml,
  slugify,
  stripTitle,
} from '../../scripts/lib/render.mjs'

test('паспорт материала разбирается из YAML, тело отделяется', () => {
  const parsed = parseFrontmatter(
    '\uFEFF---\ntitle: Тест\nnumber: 7\naliases: [Один, "Два: три"]\ntags:\n  - ось\n---\n\n# Тест\nТекст\n',
  )
  assert.equal(parsed.data.title, 'Тест')
  assert.equal(parsed.data.number, 7)
  assert.deepEqual(parsed.data.aliases, ['Один', 'Два: три'])
  assert.deepEqual(parsed.data.tags, ['ось'])
  assert.equal(parsed.body, '\n# Тест\nТекст\n')
  assert.equal(stripBom('\uFEFFx'), 'x')
})

test('карта томов сохраняет порядок и описания', () => {
  const readme = [
    '## 00_Ядро',
    '',
    'Основной концепт и карты.',
    '',
    '| Материал | О чём |',
    '|---|---|',
    '| [001_ОСЬ.md](00_Ядро/001_ОСЬ.md) | Концепт. |',
    '| [005_ОСЬ.md](00_Ядро/005_ОСЬ.md) | Карта. |',
    '',
    '## 10_Оболочка_и_обмен',
    '',
    'Орбита и свет.',
    '',
    '| Материал | О чём |',
    '|---|---|',
    '| [006_Венец.md](10_Оболочка_и_обмен/006_Венец.md) | Венец. |',
  ].join('\n')
  const volumes = parseVolumeMap(readme)
  assert.equal(volumes.length, 2)
  assert.equal(volumes[0].title, 'Ядро')
  assert.equal(volumes[0].description, 'Основной концепт и карты.')
  assert.deepEqual(volumes[0].materialFiles, ['Тома/00_Ядро/001_ОСЬ.md', 'Тома/00_Ядро/005_ОСЬ.md'])
  assert.equal(volumes[0].summaries.get('Тома/00_Ядро/001_ОСЬ.md'), 'Концепт.')
  assert.equal(volumes[1].title, 'Оболочка и обмен')
})

test('маршруты читаются из списка и не захватывают соседний заголовок', () => {
  const readme = [
    '### Маршруты чтения',
    '',
    '1. **Быстро о мире** (15 минут). [001](00_Ядро/001_ОСЬ.md) — разделы 1.0–1.5.',
    '2. **Оболочка и обмен.** [006](10_Оболочка/006_Венец.md).',
    '',
    '## 00_Ядро',
    '',
    '1. **Не маршрут.**',
  ].join('\n')
  const routes = parseRoutes(readme)
  assert.deepEqual(
    routes.map((route) => route.title),
    ['Быстро о мире', 'Оболочка и обмен.'],
  )
  assert.equal(routes[0].id, 'route-1')
  assert.equal(routes.length, 2)
})

test('подписи ассетов берутся только из ссылок assets/', () => {
  const captions = parseAssetCaptions(
    'Схема: [разрез Мез](assets/00_Ядро/схема_мез.svg) и [ещё](assets/Концепт-арты/X.png). Не ассет: [ссылка](docs/README.md).',
  )
  assert.equal(captions.get('assets/00_Ядро/схема_мез.svg'), 'разрез Мез')
  assert.equal(captions.get('assets/Концепт-арты/X.png'), 'ещё')
  assert.equal(captions.has('docs/README.md'), false)
})

test('описание проекта очищается и начинается с заглавной', () => {
  assert.equal(
    parseProjectDescription('# ОСЬ\n\nМир ОСЬ: глубинный узел — планета Керн.\n\n**Тип:** мир'),
    'Глубинный узел — планета Керн.',
  )
  assert.equal(parseProjectDescription('# ОСЬ\n\n## Раздел'), '')
})

test('SVG даёт размеры, title и desc; viewBox — запасной размер', () => {
  const info = parseSvgInfo(
    '<svg viewBox="0 0 120 80"><title>Схема &amp; разрез</title><desc>Подпись</desc></svg>',
  )
  assert.deepEqual(info, {
    width: 120,
    height: 80,
    title: 'Схема & разрез',
    description: 'Подпись',
  })
  assert.throws(() => parseSvgInfo('<svg><title>Без размера</title></svg>'), /размеры SVG/u)
})

test('слаги, экранирование и первая буква', () => {
  assert.equal(slugify('Меза-0 «Сердце»'), 'meza-0-serdtse')
  assert.equal(escapeHtml(`<a href="x">'&</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&lt;/a&gt;')
  assert.equal(capitalizeFirst('схема'), 'Схема')
})

test('заголовок и подзаголовок отделяются от тела', () => {
  const result = stripTitle('# Заголовок\n\n### Подзаголовок\n\nПервый абзац.\n')
  assert.equal(result.subtitle, 'Подзаголовок')
  assert.equal(result.body, '\n\nПервый абзац.\n')
  const withoutSubtitle = stripTitle('# Заголовок\n\n## 1.1. Раздел\n')
  assert.equal(withoutSubtitle.subtitle, null)
  assert.match(withoutSubtitle.body, /## 1\.1\. Раздел/u)
})

test('рендер: wiki-ссылки, схема, таблица, якоря и числа', () => {
  const env = {
    resolveWikiTitle() {
      return 'Целевой материал'
    },
    renderWikiLink(meta) {
      return `<a class="wikilink" href="#/material/1">${escapeHtml(meta.label || 'Целевой материал')}</a>`
    },
    resolveFigureMeta() {
      return { caption: 'Разрез', alt: 'Разрез', id: 'scheme-1' }
    },
    renderFigure() {
      return '<figure class="figure" data-figure-id="scheme-1">figure</figure>'
    },
  }
  const body = [
    'Вводный абзац со ссылкой [[001_ОСЬ]] и числом 4_200_000.',
    '',
    '## 1.1. Раздел',
    '',
    '| Параметр | Значение |',
    '|---|---|',
    '| Население | 4_200_000 |',
    '',
    '### Подраздел',
    '',
    '```text',
    '4_200_000 — это код, а не число',
    '```',
    '',
    '![[../../assets/00_Ядро/схема_мез.svg]]',
    '',
    'Текст после схемы.',
  ].join('\n')
  const rendered = renderMaterialBody(body, env)
  assert.deepEqual(rendered.toc, [{ id: 's-1-1', address: '1.1', title: 'Раздел' }])
  assert.match(rendered.html, /<h2 id="s-1-1">1\.1\. Раздел<\/h2>/u)
  assert.match(rendered.html, /<h3 id="s-1-1-podrazdel">Подраздел<\/h3>/u)
  assert.match(rendered.html, /<a class="wikilink" href="#\/material\/1">Целевой материал<\/a>/u)
  assert.match(rendered.html, /4\u00A0200\u00A0000/u)
  assert.match(rendered.html, /<div class="table-wrap"><table>/u)
  assert.match(rendered.html, /<figure class="figure" data-figure-id="scheme-1">figure<\/figure>/u)
  assert.match(rendered.html, /4_200_000 — это код/u)
  assert.equal(rendered.html.includes('[['), false)
  assert.equal(rendered.searchSections[0].id, '')
  assert.equal(rendered.searchSections[1].title, '1.1. Раздел')
  assert.match(rendered.searchSections[1].text, /Схема: Разрез/u)
  assert.ok(rendered.minutes >= 1)
})

test('маршрут рендерится без внешнего ведущего абзаца и снимает сильный акцент', () => {
  const html = renderRouteHtml('**Быстро о мире** (15 минут). [001](00_Ядро/001_ОСЬ.md).')
  assert.match(html, /\(15 минут\)/u)
  assert.equal(html.includes('<strong>'), false)
  assert.equal(html.includes('<p>'), false)
})
