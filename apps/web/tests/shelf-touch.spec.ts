import { test, expect } from '@playwright/test'
test('cartão parcial no toque não mostra fragmento de preço, e seta revela preço inteiro', async ({
  browser,
}) => {
  const context = await browser.newContext({
    baseURL: process.env.ORELHA_TEST_URL ?? 'http://127.0.0.1:3210',
    viewport: { width: 390, height: 1000 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  try {
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByRole('banner')).toHaveAttribute('data-ready', 'true')
    await page.getByRole('link', { name: 'Encontre sua próxima leitura', exact: true }).tap()
    const shelf = page.getByRole('region', { name: 'Para descobrir', exact: true })
    await shelf.scrollIntoViewIfNeeded()
    const index = await shelf.locator('.book-card').evaluateAll((cards) => {
      const bounds = cards[0].parentElement!.getBoundingClientRect()
      return cards.findIndex((card) => {
        const rect = card.getBoundingClientRect()
        return rect.left < bounds.right - 5 && rect.right > bounds.right + 10
      })
    })
    expect(index).toBeGreaterThan(0)
    const card = shelf.locator('.book-card').nth(index)
    await expect(card.locator('.book-reveal')).toHaveCSS('visibility', 'hidden')
    await shelf.getByRole('button', { name: 'Avançar em Para descobrir' }).tap()
    await expect(card.locator('.book-reveal')).toHaveCSS('visibility', 'visible')
    await expect(card.locator('.book-price')).toBeVisible()
    await expect(card.getByRole('link', { name: 'Ver os detalhes' })).toBeVisible()
  } finally {
    await context.close()
  }
})
