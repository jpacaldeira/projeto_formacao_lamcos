import { test, expect } from '@playwright/test'

for (const width of [1440, 390]) {
  test(`setas de todas as prateleiras recebem cliques e percorrem os extremos em ${width}px`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
      hasTouch: width === 390,
      reducedMotion: 'reduce',
    })
    try {
      const page = await context.newPage()
      await page.goto(process.env.ORELHA_TEST_URL ?? 'http://127.0.0.1:3210')
      await expect(page.getByRole('banner')).toHaveAttribute('data-ready', 'true')
      for (const shelf of await page.getByRole('main').locator('.shelf').all()) {
        const next = shelf.getByRole('button', { name: /Avançar/ })
        const back = shelf.getByRole('button', { name: /Voltar/ })
        const track = shelf.locator('.shelf-track')
        await next.scrollIntoViewIfNeeded()
        if (await next.isEnabled())
          expect(
            await next.evaluate((el) => {
              const r = el.getBoundingClientRect()
              return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
            }),
          ).toBe(true)
        let steps = 0
        while (await next.isEnabled()) {
          const before = await track.evaluate((el) => el.scrollLeft)
          await next.click()
          await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(before + 1)
          expect(++steps).toBeLessThan(15)
        }
        while (await back.isEnabled()) {
          const before = await track.evaluate((el) => el.scrollLeft)
          await back.click()
          await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeLessThan(before - 1)
          expect(++steps).toBeLessThan(30)
        }
        expect(await track.evaluate((el) => el.scrollLeft)).toBeLessThanOrEqual(14)
      }
    } finally {
      await context.close()
    }
  })
}
