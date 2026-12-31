#!/usr/bin/env node
/**
 * Сборка данных читателя из корпуса вольта.
 *
 *   node scripts/build-content.mjs --project <PROJECT_ROOT>
 *   node scripts/build-content.mjs --project <PROJECT_ROOT> --check
 *
 * Приложение читает только `src/generated/*` и `public/media/*`; исходный
 * корпус остаётся в вольте и не изменяется.
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { buildProjectModel } from './lib/model.mjs'

const appRoot = path.resolve(import.meta.dirname, '..')

function parseArgs(argv) {
  let project = process.env.DEEP_AXIS_PROJECT_ROOT ?? process.env.PROJECT_ROOT ?? ''
  let check = false
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--check') check = true
    else if (arg === '--project') {
      const value = argv[index + 1]
      if (!value) throw new Error('--project требует путь к корню проекта')
      project = value
      index += 1
    } else if (arg.startsWith('--project=')) {
      project = arg.slice('--project='.length)
    } else if (arg.startsWith('--')) {
      throw new Error(`Неизвестный аргумент: ${arg}`)
    }
  }
  if (!project) {
    throw new Error(
      'Укажи корень проекта: --project "F:/Obsidian/Vault/projects/04_deep-axis" или DEEP_AXIS_PROJECT_ROOT',
    )
  }
  return { project: path.resolve(project), check }
}

function json(value) {
  return `${JSON.stringify(value, null, 2)}\n`
}

function assertOrWrite(file, bytes, check, differences) {
  const existing = fs.existsSync(file) ? fs.readFileSync(file) : null
  const equal =
    existing !== null && existing.equals(Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes))
  if (equal) return
  if (check) {
    differences.push(path.relative(appRoot, file).replaceAll('\\', '/'))
    return
  }
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, bytes)
}

async function conceptVariantBuffer(source, width) {
  return sharp(source)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 82, effort: 4 })
    .toBuffer()
}

function schemeSourceBuffer(file) {
  return fs.readFileSync(file)
}

async function build() {
  const { project, check } = parseArgs(process.argv.slice(2))
  const model = buildProjectModel(project)
  const differences = []
  const generatedRoot = path.join(appRoot, 'src', 'generated')
  const materialsRoot = path.join(generatedRoot, 'materials')

  assertOrWrite(path.join(generatedRoot, 'library.json'), json(model.library), check, differences)
  assertOrWrite(
    path.join(generatedRoot, 'search.json'),
    `${JSON.stringify(model.search)}\n`,
    check,
    differences,
  )
  for (const content of model.contents) {
    const name = `${String(content.number).padStart(3, '0')}.json`
    assertOrWrite(path.join(materialsRoot, name), json(content), check, differences)
  }

  for (const item of model.mediaPlan.schemes) {
    assertOrWrite(
      path.join(appRoot, item.target),
      schemeSourceBuffer(item.source),
      check,
      differences,
    )
  }

  for (const item of model.mediaPlan.concept) {
    for (const width of item.widths) {
      const file = path.join(
        appRoot,
        item.targetDirectory,
        `${item.scene.toLowerCase()}-${width}.webp`,
      )
      const bytes = await conceptVariantBuffer(item.source, width)
      assertOrWrite(file, bytes, check, differences)
    }
  }

  if (check) {
    if (differences.length > 0) {
      console.error(`Контент расходится с корпусом (${differences.length}):`)
      for (const difference of differences) console.error(`  ${difference}`)
      process.exit(1)
    }
    console.log(
      `Контент актуален: ${model.library.stats.materials} материалов, ${model.library.stats.schemes} схем, ${model.library.stats.conceptArt} концепт-артов.`,
    )
    return
  }

  console.log(
    `Собрано: ${model.library.stats.materials} материалов, ${model.library.stats.schemes} схем, ${model.library.stats.conceptArt} концепт-артов.`,
  )
}

try {
  await build()
} catch (error) {
  console.error(`build-content: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
}
