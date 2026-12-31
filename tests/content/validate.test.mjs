import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { checkGeneratedContent } from '../../scripts/lib/validate-content.mjs'

const appRoot = path.resolve(import.meta.dirname, '..', '..')

test('собранный контент приложения согласован', () => {
  const result = checkGeneratedContent(appRoot)
  assert.deepEqual(result.issues, [])
  assert.ok(result.stats)
  assert.equal(result.stats.materials, 37)
  assert.equal(result.stats.volumes, 11)
  assert.equal(result.stats.schemes, 84)
  assert.equal(result.stats.conceptArt, 9)
})

test('валидатор честно сообщает о пустом срезе, а не падает', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'deep-axis-check-'))
  try {
    fs.mkdirSync(path.join(temp, 'src', 'generated'), { recursive: true })
    const library = {
      schemaVersion: '1.0',
      stats: { volumes: 0, materials: 0, sections: 0, schemes: 0, conceptArt: 0, routes: 0 },
      world: { name: 'ОСЬ', description: '', population: null, rules: {} },
      volumes: [],
      materials: [],
      routes: [],
      schemes: [],
      conceptArt: [],
    }
    fs.writeFileSync(path.join(temp, 'src', 'generated', 'library.json'), JSON.stringify(library))
    fs.writeFileSync(
      path.join(temp, 'src', 'generated', 'search.json'),
      JSON.stringify({ schemaVersion: '1.0', entries: [] }),
    )
    const result = checkGeneratedContent(temp)
    assert.ok(result.issues.includes('нет ни одного материала'))
    assert.ok(result.issues.includes('нет ни одного тома'))
    assert.ok(result.issues.includes('нет ни одной схемы'))
    assert.ok(result.issues.includes('нет ни одного концепт-арта'))
    assert.equal(result.stats?.materials, 0)
  } finally {
    fs.rmSync(temp, { recursive: true, force: true })
  }
})

test('валидатор не молчит, если нет library.json', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'deep-axis-check-'))
  try {
    const result = checkGeneratedContent(temp)
    assert.deepEqual(result.issues, ['нет src/generated/library.json'])
    assert.equal(result.stats, null)
  } finally {
    fs.rmSync(temp, { recursive: true, force: true })
  }
})
