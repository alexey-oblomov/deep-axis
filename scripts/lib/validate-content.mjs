/**
 * Проверка уже собранного контента приложения. Работает без вольта: по
 * `src/generated` и `public/media` ловит рассинхрон, битые ссылки и пустые
 * данные. Возвращает список проблем и сводку.
 */
import fs from 'node:fs'
import path from 'node:path'

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function existsNonEmpty(file) {
  return fs.existsSync(file) && fs.statSync(file).isFile() && fs.statSync(file).size > 0
}

function stripTags(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/giu, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/giu, ' ')
    .replace(/<[^>]+>/gu, ' ')
    .replace(/&[a-z#0-9]+;/giu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
}

export function checkGeneratedContent(appRoot) {
  const issues = []
  const push = (message) => issues.push(message)

  const generatedRoot = path.join(appRoot, 'src', 'generated')
  const libraryFile = path.join(generatedRoot, 'library.json')
  const searchFile = path.join(generatedRoot, 'search.json')
  if (!fs.existsSync(libraryFile))
    return { issues: ['нет src/generated/library.json'], stats: null }
  if (!fs.existsSync(searchFile)) return { issues: ['нет src/generated/search.json'], stats: null }

  let library
  let search
  try {
    library = readJson(libraryFile)
    search = readJson(searchFile)
  } catch (error) {
    return {
      issues: [
        `generated JSON не читается: ${error instanceof Error ? error.message : String(error)}`,
      ],
      stats: null,
    }
  }

  if (library.schemaVersion !== '1.0') push(`library.schemaVersion = ${library.schemaVersion}`)
  const materials = Array.isArray(library.materials) ? library.materials : []
  const volumes = Array.isArray(library.volumes) ? library.volumes : []
  const schemes = Array.isArray(library.schemes) ? library.schemes : []
  const conceptArt = Array.isArray(library.conceptArt) ? library.conceptArt : []
  const routes = Array.isArray(library.routes) ? library.routes : []

  const numberSet = new Set(materials.map((material) => material.number))
  const schemeIds = new Set(schemes.map((scheme) => scheme.id))
  const conceptIds = new Set(conceptArt.map((art) => art.id))
  const volumeCodes = new Set(volumes.map((volume) => volume.code))
  const searchEntryByNumber = new Map((search.entries ?? []).map((entry) => [entry.number, entry]))

  if (library.stats.volumes !== volumes.length) push('stats.volumes не совпадает с числом томов')
  if (library.stats.materials !== materials.length)
    push('stats.materials не совпадает с числом материалов')
  if (library.stats.schemes !== schemes.length) push('stats.schemes не совпадает с числом схем')
  if (library.stats.conceptArt !== conceptArt.length)
    push('stats.conceptArt не совпадает с числом концепт-артов')
  if (library.stats.routes !== routes.length) push('stats.routes не совпадает с числом маршрутов')
  if (materials.length === 0) push('нет ни одного материала')
  if (volumes.length === 0) push('нет ни одного тома')
  if (schemes.length === 0) push('нет ни одной схемы')
  if (conceptArt.length === 0) push('нет ни одного концепт-арта')

  const seenNumbers = new Set()
  const seenSchemeIds = new Set()
  const usedSchemes = new Set()
  for (const material of materials) {
    if (seenNumbers.has(material.number)) push(`повтор материала ${material.number}`)
    seenNumbers.add(material.number)
    if (!Number.isInteger(material.order)) push(`материал ${material.number}: order не целое`)
    if (material.order < 0 || material.order >= materials.length)
      push(`материал ${material.number}: order вне диапазона`)
    if (!volumeCodes.has(material.volumeCode))
      push(`материал ${material.number}: неизвестный том ${material.volumeCode}`)
    if (material.conceptArtId && !conceptIds.has(material.conceptArtId))
      push(`материал ${material.number}: неизвестный концепт-арт ${material.conceptArtId}`)
    if (material.previousNumber !== null && !numberSet.has(material.previousNumber))
      push(`материал ${material.number}: битый previousNumber`)
    if (material.nextNumber !== null && !numberSet.has(material.nextNumber))
      push(`материал ${material.number}: битый nextNumber`)
    if (!Array.isArray(material.figureIds)) push(`материал ${material.number}: нет figureIds`)
    for (const id of material.figureIds ?? []) {
      if (!schemeIds.has(id)) push(`материал ${material.number}: неизвестная схема ${id}`)
      usedSchemes.add(id)
    }
    if (material.figureCount !== (material.figureIds ?? []).length)
      push(`материал ${material.number}: figureCount не совпадает с figureIds`)
  }

  for (const volume of volumes) {
    if (!volume.materialNumbers?.length) push(`том ${volume.code}: нет материалов`)
    for (const number of volume.materialNumbers ?? []) {
      if (!numberSet.has(number)) push(`том ${volume.code}: неизвестный материал ${number}`)
    }
    if (volume.materialCount !== (volume.materialNumbers ?? []).length)
      push(`том ${volume.code}: materialCount не совпадает`)
    for (const id of volume.conceptArtIds ?? []) {
      if (!conceptIds.has(id)) push(`том ${volume.code}: неизвестный концепт-арт ${id}`)
    }
  }

  for (const scheme of schemes) {
    if (!scheme.id) push('схема без id')
    if (seenSchemeIds.has(scheme.id)) push(`повтор схемы ${scheme.id}`)
    seenSchemeIds.add(scheme.id)
    if (!scheme.mediaPath) push(`схема ${scheme.id}: нет mediaPath`)
    else if (!existsNonEmpty(path.join(appRoot, 'public', ...scheme.mediaPath.split('/')))) {
      push(`схема ${scheme.id}: нет файла ${scheme.mediaPath}`)
    }
    if (!scheme.caption) push(`схема ${scheme.id}: пустая подпись`)
    if (!scheme.alt) push(`схема ${scheme.id}: пустой alt`)
    if (!volumeCodes.has(scheme.volumeCode)) push(`схема ${scheme.id}: неизвестный том`)
  }
  for (const id of schemeIds) {
    if (!usedSchemes.has(id)) push(`схема ${id} не встроена ни в один материал`)
  }

  for (const art of conceptArt) {
    if (!numberSet.has(art.materialNumber))
      push(`концепт-арт ${art.id}: неизвестный материал ${art.materialNumber}`)
    if (!art.sources?.length) push(`концепт-арт ${art.id}: нет источников`)
    for (const source of art.sources ?? []) {
      if (!existsNonEmpty(path.join(appRoot, 'public', ...source.src.split('/'))))
        push(`концепт-арт ${art.id}: нет файла ${source.src}`)
    }
    if (!art.title) push(`концепт-арт ${art.id}: пустой заголовок`)
    if (!art.alt) push(`концепт-арт ${art.id}: пустой alt`)
  }

  for (const route of routes) {
    if (!route.title) push(`маршрут ${route.id}: пустой заголовок`)
    if (/material\/undefined/u.test(route.html ?? '')) push(`маршрут ${route.id}: битая ссылка`)
    for (const match of String(route.html ?? '').matchAll(/#\/material\/(\d+)/gu)) {
      if (!numberSet.has(Number(match[1])))
        push(`маршрут ${route.id}: неизвестный материал ${match[1]}`)
    }
  }

  for (const material of materials) {
    const contentFile = path.join(
      generatedRoot,
      'materials',
      `${String(material.number).padStart(3, '0')}.json`,
    )
    if (!fs.existsSync(contentFile)) {
      push(`материал ${material.number}: нет ${path.relative(appRoot, contentFile)}`)
      continue
    }
    let content
    try {
      content = readJson(contentFile)
    } catch (error) {
      push(
        `материал ${material.number}: JSON не читается (${error instanceof Error ? error.message : String(error)})`,
      )
      continue
    }
    if (content.number !== material.number)
      push(`материал ${material.number}: номер в файле другой`)
    if (!content.html?.trim()) push(`материал ${material.number}: пустой HTML`)
    if (!Array.isArray(content.toc)) push(`материал ${material.number}: нет toc`)
    if ((content.toc ?? []).length !== material.sectionCount)
      push(`материал ${material.number}: sectionCount не совпадает с toc`)
    if (content.words !== material.wordCount)
      push(`материал ${material.number}: wordCount не совпадает`)
    if (content.minutes !== material.readingMinutes)
      push(`материал ${material.number}: readingMinutes не совпадает`)

    const html = String(content.html ?? '')
    if (/!\[\[|\[\[/u.test(html)) push(`материал ${material.number}: в HTML остались wiki-ссылки`)
    const visible = stripTags(html)
    if (/\d_\d/u.test(visible))
      push(`материал ${material.number}: в тексте остались подчёркивания чисел`)
    if (/<!--/u.test(html)) push(`материал ${material.number}: в HTML остались комментарии`)

    const headingIds = [...html.matchAll(/<h[2-6]\b[^>]*\bid="([^"]+)"/gu)].map((match) => match[1])
    const uniqueHeadingIds = new Set(headingIds)
    if (uniqueHeadingIds.size !== headingIds.length)
      push(`материал ${material.number}: повторяются id заголовков`)
    for (const item of content.toc ?? []) {
      if (!item.id || !uniqueHeadingIds.has(item.id)) {
        push(`материал ${material.number}: id раздела «${item.title}» не найден в HTML`)
      }
    }

    for (const match of html.matchAll(/href="#\/material\/(\d+)"/gu)) {
      if (!numberSet.has(Number(match[1]))) {
        push(`материал ${material.number}: внутренняя ссылка на неизвестный материал ${match[1]}`)
      }
    }
    for (const match of html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gu)) {
      const src = match[1]
      if (!src || !existsNonEmpty(path.join(appRoot, 'public', ...src.split('/')))) {
        push(`материал ${material.number}: нет картинки ${src}`)
      }
    }

    const entry = searchEntryByNumber.get(material.number)
    if (!entry) push(`материал ${material.number}: нет в поисковом индексе`)
    else {
      if (!Array.isArray(entry.sections) || entry.sections.length === 0)
        push(`материал ${material.number}: пустой поисковый индекс`)
      for (const section of entry.sections ?? []) {
        if (section.id && !uniqueHeadingIds.has(section.id)) {
          push(`материал ${material.number}: поисковый раздел «${section.title}» без заголовка`)
        }
      }
    }
  }

  for (const number of searchEntryByNumber.keys()) {
    if (!numberSet.has(number)) push(`поисковый индекс: неизвестный материал ${number}`)
  }

  return {
    issues: [...new Set(issues)],
    stats: {
      volumes: volumes.length,
      materials: materials.length,
      sections: materials.reduce((sum, material) => sum + material.sectionCount, 0),
      schemes: schemes.length,
      conceptArt: conceptArt.length,
      routes: routes.length,
    },
  }
}
