/**
 * Единственный словарь системных статусов интерфейса.
 * Цвет — только подкрепление слова; значения совпадают с `src/index.css`
 * и `design-system/project/tokens.css`.
 */
export type Status = 'ok' | 'warn' | 'alert'

export interface StatusStyle {
  label: string
  dot: string
  text: string
  bg: string
  cssVar: '--ok' | '--warn' | '--alert'
}

export const STATUS: Record<Status, StatusStyle> = {
  ok: {
    label: 'штатно',
    dot: '#64b89d',
    text: '#8edcc5',
    bg: 'rgba(100, 184, 157, 0.12)',
    cssVar: '--ok',
  },
  warn: {
    label: 'внимание',
    dot: '#d18e4f',
    text: '#edbd86',
    bg: 'rgba(209, 142, 79, 0.12)',
    cssVar: '--warn',
  },
  alert: {
    label: 'кризис',
    dot: '#cc7072',
    text: '#f0a5a6',
    bg: 'rgba(204, 112, 114, 0.14)',
    cssVar: '--alert',
  },
}

export const STATUS_ORDER: readonly Status[] = ['ok', 'warn', 'alert']
