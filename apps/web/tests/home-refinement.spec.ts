import { test, expect, type Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
const output = '.impeccable/home-review'
async function catalog(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('banner')).toHaveAttribute('data-ready', 'true')
  await page.getByRole('link', { name: 'Encontre sua próxima leitura', exact: true }).click()
  await expect(page.locator('#catalogo')).toBeInViewport()
  await expect(page.locator('.catalog-page')).not.toHaveAttribute('data-scrolling', 'true')
}
test('abertura própria, header arredondado e passagem ao catálogo', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Só mais um capítulo.' })).toBeVisible()
  await expect(page.locator('.header-inner')).toHaveCSS('border-radius', '30px')
  await page.getByRole('link', { name: 'Encontre sua próxima leitura', exact: true }).click()
  await expect(page).toHaveURL(/#catalogo$/)
  await expect(page.getByRole('heading', { name: 'Explore o catálogo' })).toBeInViewport()
  await page.goto('/?q=Marina')
  await expect(page.locator('.home-intro')).toHaveCount(0)
})
test('fileiras compactas, animação sem mover título e expansão fora do recorte', async ({
  page,
}) => {
  await catalog(page)
  const shelf = page.locator('.shelf').first()
  const card = shelf.locator('.book-card').first()
  await card.scrollIntoViewIfNeeded()
  const before = await card.locator('h3').boundingBox()
  const next = shelf.locator('xpath=following-sibling::section').first()
  const gap = await next.evaluate((element) => {
    const previous = element.previousElementSibling!
    return element.getBoundingClientRect().top - previous.getBoundingClientRect().bottom
  })
  expect(gap).toBeLessThan(50)
  await card.hover()
  await expect(page.getByTestId('book-quick-view')).toBeVisible()
  expect(await card.locator('h3').boundingBox()).toEqual(before)
  await expect(card.locator('.book-reveal')).toHaveCSS('display', 'none')
  const panel = await page.getByTestId('book-quick-view').boundingBox()
  expect(panel!.width).toBeGreaterThan(160)
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('book-quick-view')).toHaveCount(0)
})
test('preço lateral não é cortado e setas controlam faixa sem barra', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 1000 })
  await catalog(page)
  const shelf = page.locator('.shelf').first()
  const track = shelf.locator('.shelf-track')
  await expect(track).toHaveCSS('scrollbar-width', 'none')
  const partial = await shelf.locator('.book-card').evaluateAll((cards) => {
    const bounds = cards[0].parentElement!.getBoundingClientRect()
    return cards.findIndex((card) => {
      const rect = card.getBoundingClientRect()
      return rect.left < bounds.right - 25 && rect.right > bounds.right + 1
    })
  })
  expect(partial).toBeGreaterThan(0)
  const edge = shelf.locator('.book-card').nth(partial)
  expect(
    Number(await edge.evaluate((el) => getComputedStyle(el).getPropertyValue('--book-presence'))),
  ).toBeLessThan(1)
  const beforeHover = await track.evaluate((el) => el.scrollLeft)
  await edge.hover({ position: { x: 10, y: 80 } })
  await expect(page.getByTestId('book-quick-view')).toHaveCount(0)
  expect(await track.evaluate((el) => el.scrollLeft)).toBe(beforeHover)
  await shelf.getByRole('button', { name: 'Avançar em Para descobrir' }).click()
  await expect(edge).toHaveAttribute('data-partial', 'false')
  await expect(page.locator('.catalog-page')).not.toHaveAttribute('data-scrolling', 'true')
  await edge.hover()
  const panel = page.getByTestId('book-quick-view')
  await expect(panel).toBeVisible()
  const rect = await panel.boundingBox()
  expect(rect!.x).toBeGreaterThanOrEqual(0)
  expect(rect!.x + rect!.width).toBeLessThanOrEqual(1100)
  await expect(panel.locator('.book-price')).toBeVisible()
  await page.screenshot({ path: `${output}/1100-expansao-lateral.png` })
  await page.mouse.move(10, 10)
  await shelf.getByRole('button', { name: 'Avançar em Para descobrir' }).click()
  await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100)
  await expect(shelf.getByRole('button', { name: 'Voltar em Para descobrir' })).toBeEnabled()
})
test('abertura e catálogo em desktop, celular e toque', async ({ page, browser }) => {
  test.setTimeout(90000)
  await mkdir(output, { recursive: true })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Só mais um capítulo.' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: `${output}/${width}-abertura.png` })
    await page.getByRole('link', { name: 'Encontre sua próxima leitura', exact: true }).click()
    await page.screenshot({ path: `${output}/${width}-catalogo.png` })
    if (width === 1440) {
      await page.locator('.shelf').first().locator('.book-card').first().hover()
      await page.screenshot({ path: `${output}/1440-expansao.png` })
      await page.keyboard.press('Escape')
    }
  }
  const context = await browser.newContext({
    baseURL: process.env.ORELHA_TEST_URL ?? 'http://127.0.0.1:3210',
    viewport: { width: 390, height: 1000 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  try {
    const mobile = await context.newPage()
    await mobile.goto('/')
    await expect(mobile.getByRole('banner')).toHaveAttribute('data-ready', 'true')
    await mobile.getByRole('link', { name: 'Encontre sua próxima leitura', exact: true }).tap()
    const card = mobile.locator('.book-card').first()
    await card.scrollIntoViewIfNeeded()
    await expect(card.locator('.book-reveal')).toHaveCSS('display', 'flex')
    await expect(card.getByRole('link', { name: 'Ver os detalhes' })).toBeVisible()
    await mobile.screenshot({ path: `${output}/390-toque.png` })
    await card.getByRole('link', { name: 'Ver os detalhes' }).tap()
    await expect(mobile).toHaveURL(/livros\/1$/)
  } finally {
    await context.close()
  }
})
