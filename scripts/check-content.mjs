#!/usr/bin/env node
/**
 * Проверка собранного контента без вольта: ссылки, медиа, поиск, счётчики.
 * Запуск: node scripts/check-content.mjs
 */
import path from 'node:path'
import { checkGeneratedContent } from './lib/validate-content.mjs'

const appRoot = path.resolve(import.meta.dirname, '..')
const result = checkGeneratedContent(appRoot)
if (result.issues.length > 0) {
  console.error(`Контент не прошёл проверку (${result.issues.length}):`)
  for (const issue of result.issues) console.error(`  ${issue}`)
  process.exit(1)
}
const stats = result.stats
console.log(
  `Контент согласован: ${stats.materials} материалов, ${stats.volumes} томов, ${stats.sections} разделов, ${stats.schemes} схем, ${stats.conceptArt} концепт-артов, ${stats.routes} маршрутов.`,
)
