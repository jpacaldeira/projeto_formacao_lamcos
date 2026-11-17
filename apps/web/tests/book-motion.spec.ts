import { test, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
const output = '.impeccable/book-motion'

test('entrada e saída suaves, reversão de hover e fade amplo sem mover capa ou título', async ({
  page,
}) => {
  await mkdir(output, { recursive: true })
  await page.goto('/')
  await expect(page.getByRole('banner')).toHaveAttribute('data-ready', 'true')
  const shelf = page.getByRole('main').locator('.shelf').first()
  const card = shelf.locator('.book-card').nth(1)
  await card.evaluate((el) =>
    window.scrollBy({
      top: el.getBoundingClientRect().top - 190,
      behavior: 'instant',
    }),
  )
  await expect(page.locator('.catalog-page')).not.toHaveAttribute('data-scrolling', 'true')
  const title = await card.locator('h3').boundingBox()
  const cover = await card.locator('.book-cover').boundingBox()
  const panel = page.getByTestId('book-quick-view')
  await card.hover()
  await expect(panel).toBeVisible()
  const entrance = await page.evaluate(async () => {
    const values = []
    for (let i = 0; i < 12; i++) {
      await new Promise(requestAnimationFrame)
      values.push(Number(getComputedStyle(document.querySelector('.book-quick-view')!).opacity))
    }
    return values
  })
  expect(entrance.some((value) => value > 0 && value < 1)).toBe(true)
  await expect(panel).toHaveCSS('opacity', '1')
  expect(await card.locator('h3').boundingBox()).toEqual(title)
  expect(await card.locator('.book-cover').boundingBox()).toEqual(cover)
  await expect(card.locator('h3')).toHaveCSS('mask-image', 'none')
  await expect(panel.locator('.book-price')).toHaveCSS('opacity', '1')
  const fadeWidth = await shelf
    .locator('.shelf-track')
    .evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue('--shelf-fade-width')))
  expect(fadeWidth).toBeGreaterThan(cover!.width)
  const last = shelf.locator('.book-card').nth(5).locator('.book-cover')
  expect(await last.evaluate((el) => getComputedStyle(el).maskImage)).toContain('linear-gradient')
  await page.screenshot({ path: `${output}/desktop.png` })
  await page.mouse.move(0, 200)
  const exit = await page.evaluate(async () => {
    const values = []
    const start = performance.now()
    while (performance.now() - start < 400) {
      await new Promise(requestAnimationFrame)
      const panel = document.querySelector('.book-quick-view')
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
  })
  expect(exit.some((value) => value?.closing && value.opacity > 0 && value.opacity < 1)).toBe(true)
  expect(exit.at(-1)).toBeNull()
  await card.hover()
  await expect(panel).toHaveCSS('opacity', '1')
  await page.mouse.move(0, 200)
  await expect(panel).toHaveAttribute('data-closing', 'true')
  await card.hover()
  await expect(panel).not.toHaveAttribute('data-closing', 'true')
  await expect(panel).toHaveCSS('opacity', '1')
  await expect(panel).toHaveCount(1)
  await panel.getByRole('link', { name: 'Ver os detalhes' }).focus()
  await page.mouse.move(0, 200)
  const keptKeyboardFocus = await page.evaluate(async () => {
    for (let i = 0; i < 20; i++) {
      await new Promise(requestAnimationFrame)
      if (!document.querySelector('.book-quick-view:not([data-closing])')) return false
    }
    return true
  })
  expect(keptKeyboardFocus).toBe(true)

  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.mouse.move(0, 200)
  await card.hover()
  await expect(panel).toHaveCSS('transition-duration', '0s')
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
})

test('toque mantém preços em fluxo e fade nas capas sem overflow', async ({ browser }) => {
  await mkdir(output, { recursive: true })
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const page = await context.newPage()
  await page.goto('/')
  await expect(page.getByRole('banner')).toHaveAttribute('data-ready', 'true')
  const card = page.getByRole('main').locator('.shelf .book-card').first()
  await card.evaluate((el) =>
    window.scrollBy({
      top: el.getBoundingClientRect().top - 200,
      behavior: 'instant',
    }),
  )
  await expect(page.locator('.catalog-page')).not.toHaveAttribute('data-scrolling', 'true')
  await expect(card.locator('.book-reveal .book-price')).toBeVisible()
  await expect(page.getByTestId('book-quick-view')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: `${output}/mobile.png` })
  await context.close()
})
