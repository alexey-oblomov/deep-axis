import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { STATUS, STATUS_ORDER } from '../../src/domain/status'

const root = process.cwd()
const css = readFileSync(join(root, 'src', 'index.css'), 'utf8')
const tokensCss = readFileSync(join(root, 'design-system', 'project', 'tokens.css'), 'utf8')
const tokensJson = JSON.parse(
  readFileSync(join(root, 'design-system', 'project', 'tokens.json'), 'utf8'),
) as {
  color: { tokens: Array<{ name: string; value: string }> }
  type: { groups: Array<{ styles: Array<{ name: string; fontSize: string }> }> }
}

const normalize = (value: string) => value.replace(/\s+/gu, '').toLowerCase()

function tokenValue(text: string, name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
  return new RegExp(`--${escaped}:\\s*([^;]+);`, 'u').exec(text)?.[1]?.trim() ?? null
}

function luminance(hex: string): number {
  const value = hex.replace('#', '')
  const channels = [0, 2, 4].map(
    (index) => Number.parseInt(value.slice(index, index + 2), 16) / 255,
  )
  const [red, green, blue] = channels.map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  )
  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0)
}

function contrast(first: string, second: string): number {
  const a = luminance(first)
  const b = luminance(second)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

describe('CSS-контракт дизайн-системы 1.1', () => {
  it('рабочие токены совпадают с tokens.css и tokens.json', () => {
    const mismatches: string[] = []
    for (const token of tokensJson.color.tokens) {
      const working = tokenValue(css, token.name)
      const artifact = tokenValue(tokensCss, token.name)
      if (working === null) mismatches.push(`index.css: --${token.name}`)
      if (artifact === null) mismatches.push(`tokens.css: --${token.name}`)
      if (working !== null && normalize(working) !== normalize(token.value)) {
        mismatches.push(`index.css: --${token.name} = ${working}`)
      }
      if (artifact !== null && normalize(artifact) !== normalize(token.value)) {
        mismatches.push(`tokens.css: --${token.name} = ${artifact}`)
      }
    }
    expect(mismatches).toEqual([])
  })

  it('палитра статусов совпадает с TS', () => {
    for (const status of STATUS_ORDER) {
      const style = STATUS[status]
      expect(tokenValue(css, style.cssVar.slice(2))?.toLowerCase()).toBe(style.dot.toLowerCase())
      expect(tokenValue(tokensCss, style.cssVar.slice(2))?.toLowerCase()).toBe(
        style.dot.toLowerCase(),
      )
    }
  })

  it('радиусы, отступы и тени перенесены без расхождений', () => {
    for (const token of [
      ['space-1', '4px'],
      ['space-4', '16px'],
      ['space-7', '48px'],
      ['r-sm', '8px'],
      ['r-md', '12px'],
      ['r-lg', '16px'],
      ['shadow', '0 30px 70px -40px rgba(0, 0, 0, 0.9)'],
      ['shadow-overlay', '0 22px 48px -18px rgba(0, 0, 0, 0.85)'],
    ] as const) {
      expect(tokenValue(css, token[0])).toBe(token[1])
      expect(tokenValue(tokensCss, token[0])).toBe(token[1])
    }
  })

  it('шкала типографики объявлена, не ниже 10.5px и совпадает с артефактом', () => {
    const sizes = {
      meta: tokenValue(css, 'text-meta'),
      small: tokenValue(css, 'text-small'),
      body: tokenValue(css, 'text-body'),
      title: tokenValue(css, 'text-title'),
      display: tokenValue(css, 'text-display'),
      hero: tokenValue(css, 'text-hero'),
    }
    expect(sizes).toEqual({
      meta: '11px',
      small: '13px',
      body: '15px',
      title: '18px',
      display: '24px',
      hero: 'clamp(56px, 9vw, 96px)',
    })
    for (const value of Object.values(sizes)) {
      expect(value).not.toBeNull()
    }
    for (const value of [sizes.meta, sizes.small, sizes.body, sizes.title, sizes.display]) {
      expect(Number.parseFloat(value ?? '0')).toBeGreaterThanOrEqual(10.5)
    }

    const styles = new Map(
      tokensJson.type.groups.flatMap((group) =>
        group.styles.map((style) => [style.name, style.fontSize] as const),
      ),
    )
    expect(styles.get('hero')).toBe(sizes.hero)
    expect(styles.get('display')).toBe(sizes.display)
    expect(styles.get('title')).toBe(sizes.title)
    expect(styles.get('body')).toBe(sizes.body)
    expect(styles.get('small')).toBe(sizes.small)
    expect(styles.get('label')).toBe(sizes.meta)
  })

  it('системные шрифты без незагруженных Inter и JetBrains Mono', () => {
    for (const source of [css, tokensCss]) {
      expect(source).not.toContain("'Inter'")
      expect(source).not.toContain('"Inter"')
      expect(source).not.toContain("'JetBrains Mono'")
      expect(source).not.toContain('"JetBrains Mono"')
      expect(source).toContain('Segoe UI')
      expect(source).toContain('Cascadia Mono')
    }
  })

  it('фокус видим и окрашен латунью', () => {
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--gold\)/u)
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline-offset:\s*2px/u)
    expect(css).not.toContain('outline: none')
  })

  it('!important есть только в prefers-reduced-motion', () => {
    const marker = '@media (prefers-reduced-motion: reduce)'
    const [before, after] = css.split(marker)
    expect(before).toBeDefined()
    expect(after).toBeDefined()
    expect(before ?? '').not.toContain('!important')
    expect(after ?? '').toContain('!important')
    expect(css).toContain(marker)
  })

  it('текст читается на всех четырёх поверхностях', () => {
    const surfaces = ['ink-0', 'ink-1', 'ink-2', 'ink-3'].map((name) => tokenValue(css, name))
    const text = ['text', 'text-soft', 'muted', 'faint', 'gold-deep'].map((name) => {
      const value = tokenValue(css, name)
      expect(value).toMatch(/^#[0-9a-f]{6}$/iu)
      return value ?? ''
    })
    for (const surface of surfaces) {
      expect(surface).toMatch(/^#[0-9a-f]{6}$/iu)
      for (const color of text) {
        expect(contrast(surface ?? '', color)).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('тени только две и они объявлены', () => {
    const shadows = [...css.matchAll(/--shadow[a-z-]*:/gu)].map((match) => match[0])
    expect(new Set(shadows)).toEqual(new Set(['--shadow:', '--shadow-overlay:']))
  })
})
