import { test, expect, type Locator } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
const output = '.impeccable/unified-card'
async function within(surface: Locator, contents: Locator[]) {
  const box = await surface.boundingBox()
  expect(box).not.toBeNull()
  for (const content of contents) {
    const item = await content.boundingBox()
    expect(item).not.toBeNull()
    expect(item!.x).toBeGreaterThanOrEqual(box!.x - 1)
    expect(item!.y).toBeGreaterThanOrEqual(box!.y - 1)
    expect(item!.x + item!.width).toBeLessThanOrEqual(box!.x + box!.width + 1)
    expect(item!.y + item!.height).toBeLessThanOrEqual(box!.y + box!.height + 1)
  }
}
test('uma superfície contínua contém capa, título, autor, preço e ação', async ({ page }) => {
  await mkdir(output, { recursive: true })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('banner')).toHaveAttribute('data-ready', 'true')
  await page.getByRole('link', { name: 'Encontre sua próxima leitura', exact: true }).click()
  const shelf = page.getByRole('region', { name: 'Entre uma leitura e outra', exact: true })
  await shelf.evaluate((element) => element.scrollIntoView({ block: 'start' }))
  await page.evaluate(() => window.scrollBy(0, -150))
  await expect(page.locator('.catalog-page')).not.toHaveAttribute('data-scrolling', 'true')
  const card = shelf.locator('.book-card').first()
  const titleBefore = await card.locator('h3').boundingBox()
  await card.hover()
  const surface = page.getByTestId('book-quick-view')
  await expect(surface).toBeVisible()
  await within(surface, [
    card.locator('.book-cover'),
    card.locator('h3'),
    card.locator('p'),
    surface.locator('.book-price'),
    surface.getByRole('link', { name: 'Ver os detalhes' }),
  ])
  expect(
    await card.locator('.book-main').evaluate((el) => getComputedStyle(el, '::before').content),
  ).toBe('none')
  await expect(surface).toHaveCSS('border-radius', '16px')
  await expect(surface.locator('.book-quick-actions')).toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)',
  )
  expect(await card.locator('h3').boundingBox()).toEqual(titleBefore)
  await page.screenshot({ path: `${output}/1440-cartao-unico.png` })
  await page.keyboard.press('Escape')
  await expect(surface).toHaveCount(0)
})
test('cartão da lateral também permanece inteiro dentro da mesma superfície', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 1000 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('banner')).toHaveAttribute('data-ready', 'true')
  await page.getByRole('link', { name: 'Encontre sua próxima leitura', exact: true }).click()
  const shelf = page.getByRole('region', { name: 'Para descobrir', exact: true })
  const index = await shelf.locator('.book-card').evaluateAll((cards) => {
    const bounds = cards[0].parentElement!.getBoundingClientRect()
    return cards.findIndex((card) => {
      const r = card.getBoundingClientRect()
      return r.left < bounds.right - 20 && r.right > bounds.right + 1
    })
  })
  expect(index).toBeGreaterThan(0)
  const card = shelf.locator('.book-card').nth(index)
  await shelf.getByRole('button', { name: 'Avançar em Para descobrir' }).click()
  await expect(card).toHaveAttribute('data-partial', 'false')
  await expect(page.locator('.catalog-page')).not.toHaveAttribute('data-scrolling', 'true')
  await card.hover()
  const surface = page.getByTestId('book-quick-view')
  await expect(surface).toBeVisible()
  await within(surface, [
    card.locator('.book-cover'),
    card.locator('h3'),
    card.locator('p'),
    surface.locator('.book-price'),
    surface.getByRole('link', { name: 'Ver os detalhes' }),
  ])
  const box = await surface.boundingBox()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(1100)
  await page.screenshot({ path: `${output}/1100-lateral-unificada.png` })
})
