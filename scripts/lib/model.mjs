/**
 * Сборка модели читателя из корпуса. Никакой записи на диск: возвращаются
 * библиотека, материалы, поисковый индекс и план медиафайлов.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {
  parseAssetCaptions,
  parseFrontmatter,
  parseProjectDescription,
  parseRoutes,
  parseSvgInfo,
  parseVolumeMap,
  normalizeSlashes,
} from './parse.mjs'
import {
  capitalizeFirst,
  escapeHtml,
  renderMaterialBody,
  renderRouteHtml,
  slugify,
  stripTitle,
} from './render.mjs'

const CONCEPT_SCENES = {
  'V-01': { title: 'Общий разрез ОСИ', materialNumber: 1 },
  'V-02': { title: 'Меза-0 «Сердце»', materialNumber: 9 },
  'V-03': { title: 'Меза-2 «Сад»', materialNumber: 10 },
  'V-04': { title: 'Меза-1 «Кузня»', materialNumber: 11 },
  'V-05': { title: 'Меза-3 «Архив»', materialNumber: 13 },
  'V-06': { title: 'Меза-4 «Щит»', materialNumber: 12 },
  'V-07': { title: 'Меза-5 «Предел»', materialNumber: 15 },
  'V-08': { title: 'Меза-6 «Тишина»', materialNumber: 16 },
  'V-10': { title: 'Венец', materialNumber: 6 },
}

const CONCEPT_WIDTHS = [480, 960, 1344]

function shortHash(value) {
  return crypto.createHash('sha1').update(value).digest('hex').slice(0, 8)
}

function walkFiles(directory, predicate) {
  if (!fs.existsSync(directory)) return []
  const result = []
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.isFile() && predicate(full)) result.push(full)
    }
  }
  walk(directory)
  return result.sort((left, right) => left.localeCompare(right, 'ru'))
}

function readText(file) {
  return fs.readFileSync(file, 'utf8')
}

function readJson(file) {
  return JSON.parse(readText(file))
}

function relativePath(root, file) {
  return normalizeSlashes(path.relative(root, file))
}

function schemeMediaPath(assetPath) {
  const base = path.posix.basename(assetPath, '.svg')
  const slug = slugify(base) || 'scheme'
  return `media/schemes/${slug}-${shortHash(assetPath)}.svg`
}

function conceptMediaPaths(scene) {
  const id = scene.toLowerCase()
  return CONCEPT_WIDTHS.map((width) => ({
    width,
    src: `media/concept/${id}-${width}.webp`,
  }))
}

function resolveAssetPath(materialFile, target) {
  const normalized = normalizeSlashes(target).replace(/^\.\//u, '')
  if (normalized.startsWith('assets/')) return normalized
  return path.posix.normalize(path.posix.join(path.posix.dirname(materialFile), normalized))
}

function selectConceptItems(items) {
  const byScene = new Map()
  for (const item of items) {
    if (!item || typeof item !== 'object') continue
    const scene = item.scene
    if (typeof scene !== 'string' || !item.file) continue
    const current = byScene.get(scene)
    if (!current) {
      byScene.set(scene, item)
      continue
    }
    if (item.selected === true) byScene.set(scene, item)
    else if (current.selected !== true && item.iteration === undefined) byScene.set(scene, item)
  }
  return byScene
}

function canonicalAssetPath(value) {
  return normalizeSlashes(decodeURIComponent(value)).replace(/^\.\//u, '')
}

function makeSchemeRecord({ projectRoot, assetPath, captions }) {
  const absolute = path.join(projectRoot, ...assetPath.split('/'))
  const svgText = readText(absolute)
  const info = parseSvgInfo(svgText, assetPath)
  const base = path.posix.basename(assetPath, '.svg')
  const caption = capitalizeFirst(captions.get(assetPath) ?? base.replaceAll('_', ' '))
  return {
    id: `scheme-${shortHash(assetPath)}`,
    kind: 'scheme',
    assetPath,
    mediaPath: schemeMediaPath(assetPath),
    caption,
    alt: info.title || caption,
    description: info.description || '',
    width: info.width,
    height: info.height,
    volumeCode: /^(\d+)_/u.exec(path.posix.basename(path.posix.dirname(assetPath)))?.[1] ?? '',
    sourceFile: assetPath,
  }
}

function figureHtml(figure) {
  const src = figure.mediaPath
  const caption = escapeHtml(figure.caption)
  const alt = escapeHtml(figure.alt)
  const label = `Открыть схему: ${figure.caption}`
  return [
    `<figure class="figure" data-figure-id="${escapeHtml(figure.id)}">`,
    `<button type="button" class="figure__open" data-lightbox data-src="${escapeHtml(src)}" data-caption="${caption}" data-alt="${alt}" data-kind="scheme" data-width="${figure.width}" data-height="${figure.height}" aria-label="${escapeHtml(label)}">`,
    `<img src="${escapeHtml(src)}" alt="${alt}" width="${figure.width}" height="${figure.height}" loading="lazy" decoding="async" />`,
    '<span class="figure__hint">Увеличить</span>',
    '</button>',
    '<span class="figure__fallback" hidden>Схема не загрузилась</span>',
    `<figcaption><span class="figure__kind">Схема</span><span class="figure__caption">${caption}</span></figcaption>`,
    '</figure>',
  ].join('\n')
}

function routeHtml(markdown, materialByFile) {
  const html = renderRouteHtml(markdown)
  return html.replace(
    /<a href="([^"]+\.md)(?:#[^"]*)?"[^>]*>([\s\S]*?)<\/a>/gu,
    (whole, href, text) => {
      const normalized = canonicalAssetPath(href)
      const file = path.posix.join('Тома', normalized)
      const material = materialByFile.get(file)
      return material
        ? `<a href="#/material/${material.number}">${escapeHtml(material.title)}</a>`
        : text
    },
  )
}

export function buildProjectModel(projectRoot) {
  const root = path.resolve(projectRoot)
  const worldFile = path.join(root, 'data', 'world.json')
  const rootReadmeFile = path.join(root, 'README.md')
  const tomaReadmeFile = path.join(root, 'Тома', 'README.md')
  const generationFile = path.join(root, 'assets', 'Концепт-арты', '_generation.json')

  for (const file of [worldFile, rootReadmeFile, tomaReadmeFile, generationFile]) {
    if (!fs.existsSync(file)) throw new Error(`Не найден источник: ${file}`)
  }

  const world = readJson(worldFile)
  const rootReadme = readText(rootReadmeFile)
  const tomaReadme = readText(tomaReadmeFile)
  const volumesRaw = parseVolumeMap(tomaReadme)
  const routesRaw = parseRoutes(tomaReadme)
  const captions = parseAssetCaptions(rootReadme)

  const materialFiles = walkFiles(
    path.join(root, 'Тома'),
    (file) => file.endsWith('.md') && /^\d{3}_/u.test(path.basename(file)),
  )
  if (materialFiles.length === 0) throw new Error('В Тома/ не найдено материалов')

  const materialsByFile = new Map()
  const materialsByNumber = new Map()
  const materialByBase = new Map()

  for (const absolute of materialFiles) {
    const file = relativePath(root, absolute)
    let parsed
    try {
      parsed = parseFrontmatter(readText(absolute))
    } catch (error) {
      throw new Error(`${file}: ${error instanceof Error ? error.message : String(error)}`)
    }
    const data = parsed.data
    const title = typeof data.title === 'string' ? data.title.trim() : ''
    const number = typeof data.number === 'number' ? data.number : Number.NaN
    if (!title) throw new Error(`${file}: пустой title`)
    if (!Number.isInteger(number) || number < 1) throw new Error(`${file}: некорректный number`)
    const fileNumber = Number(/^(\d{3})_/u.exec(path.basename(absolute))?.[1])
    if (fileNumber !== number) throw new Error(`${file}: номер в имени не совпадает с паспортом`)
    if (materialsByNumber.has(number)) throw new Error(`${file}: номер материала повторяется`)

    const material = {
      number,
      title,
      aliases: Array.isArray(data.aliases) ? data.aliases.map(String) : [],
      type: typeof data.type === 'string' ? data.type : '',
      status: typeof data.status === 'string' ? data.status : '',
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      file,
      body: parsed.body,
      parent: typeof data.parent === 'string' ? data.parent : null,
    }
    materialsByFile.set(file, material)
    materialsByNumber.set(number, material)
    materialByBase.set(path.basename(file, '.md'), material)
  }

  const volumeByFile = new Map()
  for (const volume of volumesRaw) {
    for (const file of volume.materialFiles) {
      if (volumeByFile.has(file)) throw new Error(`Материал указан в двух томах: ${file}`)
      if (!materialsByFile.has(file))
        throw new Error(`В карте томов указан несуществующий файл: ${file}`)
      volumeByFile.set(file, volume)
    }
  }
  const missingFromMap = [...materialsByFile.keys()].filter((file) => !volumeByFile.has(file))
  if (missingFromMap.length > 0) {
    throw new Error(`Материалы не указаны в карте Тома/README.md: ${missingFromMap.join(', ')}`)
  }

  const orderedMaterials = []
  for (const volume of volumesRaw) {
    for (const file of volume.materialFiles) {
      const material = materialsByFile.get(file)
      if (material) orderedMaterials.push({ material, volume })
    }
  }

  const conceptItems = selectConceptItems(readJson(generationFile).items ?? [])
  const conceptArt = []
  const conceptByMaterial = new Map()
  for (const [scene, meta] of Object.entries(CONCEPT_SCENES)) {
    const item = conceptItems.get(scene)
    if (!item) throw new Error(`Не найден выбранный концепт-арт для сцены ${scene}`)
    const sourceFile = canonicalAssetPath(item.file)
    const absolute = path.join(root, ...sourceFile.split('/'))
    if (!fs.existsSync(absolute)) throw new Error(`Не найден файл концепт-арта: ${sourceFile}`)
    const material = materialsByNumber.get(meta.materialNumber)
    if (!material) throw new Error(`Для сцены ${scene} нет материала ${meta.materialNumber}`)
    const record = {
      id: scene.toLowerCase(),
      scene,
      title: meta.title,
      alt: `${meta.title} — концепт-арт, не канон`,
      materialNumber: meta.materialNumber,
      width: Number(item.width) || 0,
      height: Number(item.height) || 0,
      sourceFile,
      src: `media/concept/${scene.toLowerCase()}-960.webp`,
      sources: conceptMediaPaths(scene),
    }
    conceptArt.push(record)
    if (conceptByMaterial.has(material.number)) {
      throw new Error(`У материала ${material.number} два концепт-арта`)
    }
    conceptByMaterial.set(material.number, record.id)
  }
  conceptArt.sort((left, right) => left.scene.localeCompare(right.scene, 'en', { numeric: true }))

  const schemes = walkFiles(path.join(root, 'assets'), (file) => file.endsWith('.svg')).map(
    (absolute) => {
      const assetPath = relativePath(root, absolute)
      return makeSchemeRecord({ projectRoot: root, assetPath, captions })
    },
  )
  const schemeByAsset = new Map(schemes.map((scheme) => [scheme.assetPath, scheme]))
  if (schemeByAsset.size !== schemes.length) throw new Error('Обнаружены повторяющиеся пути схем')

  const materialNumberByBase = new Map(
    [...materialByBase].map(([base, material]) => [base, material.number]),
  )

  const metaByNumber = new Map()
  const contentByNumber = new Map()
  const searchEntries = []

  for (let order = 0; order < orderedMaterials.length; order += 1) {
    const entry = orderedMaterials[order]
    const { material, volume } = entry
    const { body, subtitle } = stripTitle(material.body)
    const usedFigures = new Set()
    const brokenLinks = []
    const env = {
      resolveWikiTitle(meta) {
        const target = String(meta.target).split('#')[0].split('|')[0].trim().replace(/\.md$/u, '')
        const base = target.split('/').pop() ?? target
        const found = materialsByNumber.get(Number(base)) ?? materialByBase.get(base)
        const label = meta.label || found?.title || target
        return label
      },
      resolveWikiLink(meta) {
        const target = String(meta.target).split('#')[0].split('|')[0].trim().replace(/\.md$/u, '')
        const base = target.split('/').pop() ?? target
        const found = materialsByNumber.get(Number(base)) ?? materialByBase.get(base)
        if (!found) {
          brokenLinks.push(meta.target)
          return { href: null, label: meta.label || target, number: null, title: target }
        }
        return {
          href: `#/material/${found.number}`,
          label: meta.label || found.title,
          number: found.number,
          title: found.title,
        }
      },
      renderWikiLink(meta) {
        const link = this.resolveWikiLink(meta)
        if (!link.href) {
          return `<span class="wikilink wikilink--missing">${escapeHtml(link.label)}</span>`
        }
        return `<a class="wikilink" href="${link.href}" title="Материал ${link.number}">${escapeHtml(link.label)}</a>`
      },
      resolveFigureMeta(target) {
        const assetPath = resolveAssetPath(material.file, target)
        const figure = schemeByAsset.get(assetPath)
        if (!figure) {
          throw new Error(`${material.file}: не найдена схема ${target} (${assetPath})`)
        }
        return figure
      },
      resolveFigure(target) {
        const figure = this.resolveFigureMeta(target)
        usedFigures.add(figure.id)
        return figureHtml(figure)
      },
      renderFigure(target) {
        return this.resolveFigure(target)
      },
    }

    const rendered = renderMaterialBody(body, env)
    if (brokenLinks.length > 0) {
      throw new Error(
        `${material.file}: битые wiki-ссылки: ${[...new Set(brokenLinks)].join(', ')}`,
      )
    }

    const schemeIds = [...usedFigures]
    const previous = orderedMaterials[order - 1]?.material.number ?? null
    const next = orderedMaterials[order + 1]?.material.number ?? null
    const meta = {
      number: material.number,
      order,
      title: material.title,
      subtitle,
      summary: (volume.summaries.get(material.file) ?? '')
        .replace(/`([^`]+)`/gu, '$1')
        .replace(/\*\*([^*]+)\*\*/gu, '$1'),
      type: material.type,
      status: material.status,
      aliases: material.aliases,
      tags: material.tags,
      volumeCode: volume.code,
      volumeTitle: volume.title,
      sectionCount: rendered.toc.length,
      figureCount: schemeIds.length,
      readingMinutes: rendered.minutes,
      wordCount: rendered.words,
      conceptArtId: conceptByMaterial.get(material.number) ?? null,
      previousNumber: previous,
      nextNumber: next,
      figureIds: schemeIds,
      sourceFile: material.file,
    }
    metaByNumber.set(material.number, meta)
    contentByNumber.set(material.number, {
      number: material.number,
      html: rendered.html,
      toc: rendered.toc,
      words: rendered.words,
      minutes: rendered.minutes,
    })
    searchEntries.push({
      number: material.number,
      order,
      sections: rendered.searchSections,
    })
  }

  const volumes = volumesRaw.map((volume) => {
    const materialNumbers = volume.materialFiles
      .map((file) => materialsByFile.get(file)?.number)
      .filter((number) => typeof number === 'number')
    return {
      code: volume.code,
      folder: volume.folder,
      title: volume.title,
      description: volume.description,
      materialNumbers,
      materialCount: materialNumbers.length,
      schemeCount: schemes.filter((scheme) => scheme.volumeCode === volume.code).length,
      conceptArtIds: conceptArt
        .filter((art) => materialNumbers.includes(art.materialNumber))
        .map((art) => art.id),
    }
  })

  const routes = routesRaw.map((route) => ({
    id: route.id,
    title: route.title.replace(/\.$/u, ''),
    html: routeHtml(route.markdown, materialsByFile),
  }))

  const materials = [...metaByNumber.values()].sort((left, right) => left.order - right.order)
  const totalSections = materials.reduce((sum, item) => sum + item.sectionCount, 0)
  const totalWords = materials.reduce((sum, item) => sum + item.wordCount, 0)
  const library = {
    schemaVersion: '1.0',
    world: {
      name: typeof world.name === 'string' ? world.name : 'ОСЬ',
      description: parseProjectDescription(rootReadme),
      population: world.population?.node ?? null,
      rules: world.rules ?? {},
    },
    stats: {
      volumes: volumes.length,
      materials: materials.length,
      sections: totalSections,
      schemes: schemes.length,
      conceptArt: conceptArt.length,
      words: totalWords,
      routes: routes.length,
    },
    volumes,
    materials,
    routes,
    schemes,
    conceptArt,
  }

  const mediaPlan = {
    schemes: schemes.map((scheme) => ({
      source: path.join(root, ...scheme.assetPath.split('/')),
      target: `public/${scheme.mediaPath}`,
    })),
    concept: conceptArt.map((art) => ({
      source: path.join(root, ...art.sourceFile.split('/')),
      scene: art.scene,
      targetDirectory: 'public/media/concept',
      widths: CONCEPT_WIDTHS,
    })),
  }

  return {
    library,
    contents: [...contentByNumber.values()].sort((left, right) => left.number - right.number),
    search: {
      schemaVersion: '1.0',
      entries: searchEntries.sort((left, right) => left.order - right.order),
    },
    mediaPlan,
    materialNumberByBase,
  }
}
