import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../../src/app/App'
import { ConceptArtCard, ConceptArtFigure, SchemeCard } from '../../src/ui/Media'
import { LightboxProvider } from '../../src/ui/Lightbox'
import { library } from '../../src/data/library'

function renderAt(hash: string) {
  window.location.hash = hash
  return render(<App />)
}

function main() {
  return screen.getByRole('main')
}

describe('обзор и полка', () => {
  it('главная объясняет проект и показывает визуальный обзор', () => {
    renderAt('#/')
    expect(screen.getByRole('heading', { level: 1, name: 'ОСЬ' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Что это' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Что здесь можно увидеть' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Как устроена ОСЬ' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'С чего начать' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Темы' })).toBeInTheDocument()
    expect(screen.getByText(/небо — слишком ненадёжная крыша/u)).toBeInTheDocument()
    expect(screen.getByText('больших Мез')).toBeInTheDocument()
    expect(screen.getByText('малая Меза')).toBeInTheDocument()
    expect(screen.getByText('жилая глубина')).toBeInTheDocument()
    expect(screen.getByText('материалов').closest('.stat')).toHaveTextContent('37')
    expect(screen.getByText('схемы').closest('.stat')).toHaveTextContent('84')
    expect(screen.getAllByRole('link', { name: /Иллюстрации/u }).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('link', { name: 'Начать с концепта' })).toHaveAttribute(
      'href',
      '#/material/1',
    )
    expect(screen.getByRole('link', { name: /Открыть полку/u })).toHaveAttribute('href', '#/shelf')
    expect(document.querySelectorAll('.world-card').length).toBe(4)
    expect(document.querySelectorAll('.theme-card').length).toBe(11)
    expect(document.querySelectorAll('.material-row').length).toBe(0)
  })

  it('полка показывает полный указатель материалов', async () => {
    const user = userEvent.setup()
    renderAt('#/')
    await user.click(screen.getByRole('link', { name: /Открыть полку/u }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Полка' })).toBeInTheDocument()
    expect(window.location.hash).toBe('#/shelf')
    await waitFor(() => expect(document.querySelectorAll('.volume').length).toBe(11))
    expect(document.querySelectorAll('.material-row').length).toBe(37)
  })

  it('переход по обложке открывает материал, фокус уходит на h1', async () => {
    const user = userEvent.setup()
    renderAt('#/')
    await user.click(screen.getByRole('link', { name: 'Начать с концепта' }))
    const heading = await screen.findByRole('heading', {
      level: 1,
      name: 'ОСЬ — глубинный узел Организации',
    })
    expect(window.location.hash).toBe('#/material/1')
    await waitFor(() => expect(document.activeElement).toBe(heading))
  })

  it('меню содержания открывается и ведёт в материал, закрываясь', async () => {
    const user = userEvent.setup()
    renderAt('#/')
    await user.click(screen.getByRole('button', { name: 'Открыть содержание' }))
    const dialog = document.querySelector<HTMLDialogElement>('dialog.mobile-nav')
    expect(dialog?.hasAttribute('open')).toBe(true)
    const nav = within(dialog as HTMLElement)
    await user.click(nav.getByRole('button', { name: 'Показать материалы тома «Ядро»' }))
    await user.click(nav.getByRole('link', { name: /Карта Мез/u }))
    await waitFor(() => expect(window.location.hash).toBe('#/material/5'))
    await waitFor(() => expect(dialog?.hasAttribute('open')).toBe(false))
    expect(await screen.findByRole('heading', { level: 1, name: 'Карта Мез' })).toBeInTheDocument()
  })
})

describe('том и иллюстрации', () => {
  it('том показывает состав и схемы', async () => {
    renderAt('#/theme/20')
    expect(screen.getByRole('heading', { level: 1, name: 'Сердце' })).toBeInTheDocument()
    await waitFor(() => expect(document.querySelectorAll('.material-card').length).toBe(3))
    expect(document.querySelectorAll('.scheme-card').length).toBe(8)
    expect(document.querySelector('.page-head__meta')).toHaveTextContent(/3\s+материала.*8\s+схем/u)
  })

  it('галерея собирает девять концепт-артов и все схемы', () => {
    renderAt('#/gallery')
    expect(screen.getByRole('heading', { level: 1, name: 'Иллюстрации' })).toBeInTheDocument()
    expect(document.querySelectorAll('.art-card').length).toBe(9)
    expect(document.querySelectorAll('.scheme-card').length).toBe(84)
    expect(document.querySelectorAll('.scheme-group').length).toBe(10)
  })
})

describe('материал', () => {
  it('читает прозу, таблицы, схемы и оглавление', async () => {
    renderAt('#/material/5')
    expect(screen.getByRole('heading', { level: 1, name: 'Карта Мез' })).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: '5.1. Что это за карта' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('table').length).toBeGreaterThan(0)
    expect(
      screen.getByRole('button', { name: 'Открыть схему: Разрез Мез, стволов, игл и биосадов' }),
    ).toBeInTheDocument()
    const aside = document.querySelector<HTMLElement>('.reading-aside')
    expect(aside).not.toBeNull()
    expect(
      within(aside as HTMLElement).getByRole('button', { name: /5\.2 Семь больших Мез/u }),
    ).toBeInTheDocument()
  })

  it('схема открывается в диалоге и закрывается кнопкой', async () => {
    const user = userEvent.setup()
    renderAt('#/material/5')
    const button = await screen.findByRole('button', {
      name: 'Открыть схему: Разрез Мез, стволов, игл и биосадов',
    })
    await user.click(button)
    const dialog = document.querySelector<HTMLDialogElement>('dialog.lightbox')
    await waitFor(() => expect(dialog?.hasAttribute('open')).toBe(true))
    expect(
      screen.getByRole('dialog', { name: 'Разрез Мез, стволов, игл и биосадов' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Закрыть просмотр' }))
    await waitFor(() => expect(dialog?.hasAttribute('open')).toBe(false))
    expect(screen.queryByRole('button', { name: 'Закрыть просмотр' })).not.toBeInTheDocument()
  })

  it('битая картинка схемы переводит фигуру в текстовый резерв', async () => {
    renderAt('#/material/5')
    await screen.findByRole('heading', { name: '5.1. Что это за карта' })
    const image = screen.getByRole('img', {
      name: 'ОСЬ — набросок разреза: Мезы, стволы, иглы и биосады',
    })
    fireEvent.error(image)
    const figure = image.closest('.figure')
    await waitFor(() => expect(figure).toHaveClass('figure--failed'))
    const fallback = figure?.querySelector('.figure__fallback')
    expect(fallback).not.toHaveAttribute('hidden')
  })

  it('оглавление ведёт к разделу и обновляет адрес', async () => {
    const user = userEvent.setup()
    const scrollSpy = vi.spyOn(Element.prototype, 'scrollIntoView')
    renderAt('#/material/5')
    await screen.findByRole('heading', { name: '5.1. Что это за карта' })
    const aside = document.querySelector<HTMLElement>('.reading-aside')
    await user.click(
      within(aside as HTMLElement).getByRole('button', { name: /5\.2 Семь больших Мез/u }),
    )
    expect(window.location.hash).toBe('#/material/5?at=s-5-2')
    expect(scrollSpy).toHaveBeenCalled()
  })

  it('неизвестный материал показывает 404', async () => {
    renderAt('#/material/999')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Страница не найдена' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/не ведёт ни в том, ни в материал/u)).toBeInTheDocument()
  })
})

describe('поиск', () => {
  it('находит совпадения и подсвечивает запрос', async () => {
    renderAt('#/search?q=Кокон')
    await screen.findByRole('heading', { name: 'Что нашлось' })
    await waitFor(() =>
      expect(document.querySelectorAll('.search-result').length).toBeGreaterThan(0),
    )
    expect(document.querySelectorAll('.search-result mark').length).toBeGreaterThan(0)
    expect(within(main()).getByRole('searchbox', { name: 'Слово, имя или раздел' })).toHaveValue(
      'Кокон',
    )
  })

  it('пустой запрос объясняет, что искать', () => {
    renderAt('#/search')
    expect(screen.getByRole('heading', { name: 'С чего начать' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Кокон' })).toBeInTheDocument()
  })

  it('промах показывает честное пустое состояние', async () => {
    renderAt('#/search?q=абракадабра-из-ниоткуда')
    expect(await screen.findByText(/ничего не найдено/u)).toBeInTheDocument()
    expect(document.querySelectorAll('.search-result').length).toBe(0)
  })

  it('форма меняет запрос и адрес', async () => {
    const user = userEvent.setup()
    renderAt('#/search')
    const input = within(main()).getByRole('searchbox', { name: 'Слово, имя или раздел' })
    await user.type(input, 'Венец{Enter}')
    await waitFor(() =>
      expect(window.location.hash).toBe('#/search?q=%D0%92%D0%B5%D0%BD%D0%B5%D1%86'),
    )
    expect(await screen.findByRole('heading', { name: 'Что нашлось' })).toBeInTheDocument()
  })

  it('диалог из шапки открывается по «/» и отправляет запрос', async () => {
    const user = userEvent.setup()
    renderAt('#/')
    await user.keyboard('/')
    const dialog = document.querySelector<HTMLDialogElement>('dialog.search-dialog')
    await waitFor(() => expect(dialog?.hasAttribute('open')).toBe(true))
    const input = within(dialog as HTMLElement).getByRole('searchbox', {
      name: 'Слово, имя или раздел',
    })
    await user.type(input, 'Тишина{Enter}')
    await waitFor(() => expect(window.location.hash).toContain('#/search?q='))
    expect(await screen.findByRole('heading', { level: 1, name: 'Поиск' })).toBeInTheDocument()
    await waitFor(() =>
      expect(document.querySelector('dialog.search-dialog')?.hasAttribute('open')).toBe(false),
    )
  })
})

describe('неизвестный адрес и изолированные компоненты', () => {
  it('неизвестный маршрут не роняет приложение', () => {
    renderAt('#/unknown')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Страница не найдена' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'На полку' })).toHaveAttribute('href', '#/shelf')
  })

  it('карточка и фигура концепт-арта открывают просмотр', async () => {
    const user = userEvent.setup()
    const art = library.conceptArt[0]
    if (!art) throw new Error('нет концепт-арта')
    render(
      <LightboxProvider>
        <ConceptArtCard art={art} />
        <ConceptArtFigure art={art} />
      </LightboxProvider>,
    )
    const buttons = screen.getAllByRole('button', { name: /Открыть концепт-арт/u })
    expect(buttons).toHaveLength(2)
    await user.click(buttons[0] as HTMLElement)
    expect(await screen.findByRole('dialog', { name: art.title })).toBeInTheDocument()
  })

  it('карточка схемы открывает просмотр по кнопке', async () => {
    const user = userEvent.setup()
    const scheme = library.schemes[0]
    if (!scheme) throw new Error('нет схемы')
    render(
      <LightboxProvider>
        <SchemeCard scheme={scheme} />
      </LightboxProvider>,
    )
    await user.click(screen.getByRole('button', { name: `Открыть схему: ${scheme.caption}` }))
    expect(await screen.findByRole('dialog', { name: scheme.caption })).toBeInTheDocument()
  })
})
