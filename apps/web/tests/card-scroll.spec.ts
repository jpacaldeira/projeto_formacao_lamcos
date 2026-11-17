import { test, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

test('expansão acompanha scroll sob o mouse e fecha suavemente quando o livro sai', async ({
  page,
}) => {
  await mkdir('.impeccable/book-continuity', { recursive: true })
  await page.goto('/')
  const catalog = page.locator('.catalog-page')
  await expect(page.getByRole('banner')).toHaveAttribute('data-ready', 'true')
  const shelf = page.getByRole('main').locator('.shelf').first()
  const card = shelf.locator('.book-card').nth(1)
  const track = shelf.locator('.shelf-track')
  const bookId = await card.getAttribute('data-book-id')
  const panel = page.locator(`.book-quick-view[data-book-id="${bookId}"]`)
  await card.evaluate((el) =>
    window.scrollBy({ top: el.getBoundingClientRect().top - 190, behavior: 'instant' }),
  )
  await expect(catalog).not.toHaveAttribute('data-scrolling', 'true')
  const box = (await card.boundingBox())!
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  await page.mouse.move(point.x, point.y)
  await expect(panel).toHaveCSS('opacity', '1')
  await page.mouse.wheel(0, 40)
  await expect(catalog).not.toHaveAttribute('data-scrolling', 'true')
  await expect(panel).not.toHaveAttribute('data-closing', 'true')
  expect((await card.boundingBox())!.y - (await panel.boundingBox())!.y).toBeCloseTo(10, 0)
  await page.screenshot({ path: '.impeccable/book-continuity/vertical.png' })
  const trace = await track.evaluate(
    async (el, { bookId, point }) => {
      const target = el.querySelector(`.book-card[data-book-id="${bookId}"]`)!
      const initial = target.getBoundingClientRect().left
      const samples = []
      el.scrollBy({ left: 600, behavior: 'smooth' })
      const start = performance.now()
      while (performance.now() - start < 950) {
        await new Promise(requestAnimationFrame)
        const card = target.getBoundingClientRect()
        const panel = document.querySelector(`.book-quick-view[data-book-id="${bookId}"]`)
        if (!panel) continue
        const rect = panel.getBoundingClientRect()
        samples.push({
          moving: card.left < initial - 1,
          inside:
            point.x >= card.left &&
            point.x <= card.right &&
            point.y >= card.top &&
            point.y <= card.bottom,
          closing: panel.hasAttribute('data-closing'),
          opacity: Number(getComputedStyle(panel).opacity),
          dx: card.left - rect.left,
          inlineLeft: (panel as HTMLElement).style.left,
          parentLeft: (panel.parentElement as HTMLElement).style.left,
          scrollLeft: el.scrollLeft,
          transition: getComputedStyle(panel).transitionProperty,
          dy: card.top - rect.top,
        })
      }
      return samples
    },
    { bookId, point },
  )
  expect(trace.some((s) => s.moving && s.inside && !s.closing)).toBe(true)
  expect(
    trace.every((s) => Math.abs(s.dx - 10) < 0.5 && Math.abs(s.dy - 10) < 0.5),
    JSON.stringify(trace),
  ).toBe(true)
  expect(trace.some((s) => s.closing && s.opacity > 0 && s.opacity < 1)).toBe(true)
  await expect(panel).toHaveCount(0)
  await expect(catalog).not.toHaveAttribute('data-scrolling', 'true')
  const visible = shelf.locator('.book-card[data-partial="false"]').first()
  await page.mouse.move(0, 200)
  await visible.hover()
  const active = page.locator('.book-quick-view:not([data-closing])')
  await expect(active).toHaveCount(1)
  await active.getByRole('link', { name: 'Ver os detalhes' }).focus()
  await page.mouse.wheel(0, 40)
  await expect(catalog).not.toHaveAttribute('data-scrolling', 'true')
  await expect(active.getByRole('link', { name: 'Ver os detalhes' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('.book-quick-view')).toHaveCount(0)
})

test('trocar de livro preserva a saída animada do anterior com apenas uma expansão ativa', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByRole('banner')).toHaveAttribute('data-ready', 'true')
  const shelf = page.getByRole('main').locator('.shelf').first()
  const first = shelf.locator('.book-card').first()
  const second = shelf.locator('.book-card').nth(1)
  await first.evaluate((el) =>
    window.scrollBy({ top: el.getBoundingClientRect().top - 190, behavior: 'instant' }),
  )
  await expect(page.locator('.catalog-page')).not.toHaveAttribute('data-scrolling', 'true')
  await first.hover()
  const oldId = await first.getAttribute('data-book-id')
  const newId = await second.getAttribute('data-book-id')
  const oldPanel = page.locator(`.book-quick-view[data-book-id="${oldId}"]`)
  const newPanel = page.locator(`.book-quick-view[data-book-id="${newId}"]`)
  await expect(oldPanel).toHaveCSS('opacity', '1')
  await second.hover()
  const exit = await page.evaluate(async (id) => {
    const values = []
    const start = performance.now()
    while (performance.now() - start < 280) {
      await new Promise(requestAnimationFrame)
      const panel = document.querySelector(`.book-quick-view[data-book-id="${id}"]`)
      values.push(
        panel
          ? {
              closing: panel.hasAttribute('data-closing'),
              opacity: Number(getComputedStyle(panel).opacity),
            }
          : null,
      )
    }
    return values
  }, oldId)
  expect(exit.some((s) => s?.closing && s.opacity > 0 && s.opacity < 1)).toBe(true)
  expect(exit.at(-1)).toBeNull()
  await expect(oldPanel).toHaveCount(0)
  await expect(newPanel).toHaveCSS('opacity', '1')
  await expect(page.locator('.book-quick-view:not([data-closing])')).toHaveCount(1)
  await page.screenshot({ path: '.impeccable/book-continuity/troca.png' })
})
