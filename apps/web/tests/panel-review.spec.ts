import { test, expect, type Page, type Browser } from '@playwright/test'
import { initialState, purchase, STORAGE_KEY } from '../src/lib/demo-state'
import { mkdir, writeFile } from 'node:fs/promises'

const output = '.impeccable/panel-restoration'
const baseURL = process.env.ORELHA_TEST_URL ?? 'http://127.0.0.1:3210'

async function seeded(browser: Browser, width: number, height: number) {
  const state = { ...initialState(), signedIn: true, cart: [2, 4] }
  const completed = purchase(state, 'card', 3)
  if (completed.orders[0]) completed.orders[0].createdAt = '2026-11-17T14:30:00-03:00'
  const context = await browser.newContext({
    baseURL,
    viewport: { width, height },
    isMobile: width < 600,
    hasTouch: width < 600,
    reducedMotion: 'reduce',
  })
  await context.addInitScript(
    ({ state, completed, key }) => {
      if (window.top !== window) return
      const fixture = location.pathname === '/pedidos' ? completed : { ...state }
      if (location.pathname === '/entrar' || location.pathname === '/criar-conta')
        fixture.signedIn = false
      localStorage.setItem(key, JSON.stringify(fixture))
    },
    { state, completed, key: STORAGE_KEY },
  )
  return context
}

async function settled(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    )
  })
}

async function capture(page: Page, label: string, manifest: object[]) {
  await settled(page)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    label + ': overflow da página',
  ).toBe(true)
  const path = `${output}/${label}.png`
  if (label === 'mobile-inicio') {
    // Chrome's beyond-viewport capture repaints offscreen touch cards with their
    // desktop display state. Stitch actual viewport frames; never override CSS.
    const { default: sharp } = await import('sharp')
    const { width, height } = page.viewportSize()!
    const total = await page.evaluate(() => document.documentElement.scrollHeight)
    const frames: { input: Buffer; left: number; top: number }[] = []
    let covered = 0
    while (covered < total) {
      await page.evaluate(
        (top) => window.scrollTo({ top, behavior: 'instant' }),
        Math.max(0, covered - 180),
      )
      await settled(page)
      const scroll = await page.evaluate(() => window.scrollY)
      const top = Math.max(0, covered - scroll)
      const length = Math.min(height - top, total - covered)
      if (length <= 0) throw new Error('Mobile viewport capture did not advance')
      const frame = await page.screenshot({ fullPage: false, animations: 'disabled' })
      frames.push({
        input: await sharp(frame).extract({ left: 0, top, width, height: length }).png().toBuffer(),
        left: 0,
        top: covered,
      })
      covered += length
    }
    await sharp({ create: { width, height: total, channels: 3, background: '#1b1b28' } })
      .composite(frames)
      .png()
      .toFile(path)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await settled(page)
  } else {
    await page.screenshot({ path, fullPage: !label.endsWith('-catalogo'), animations: 'disabled' })
  }
  manifest.push({
    path,
    url: page.url(),
    width: page.viewportSize()!.width,
    capture:
      label === 'mobile-inicio'
        ? 'stitched native viewport frames'
        : label.endsWith('-catalogo')
          ? 'viewport after scroll'
          : 'fullPage from document top',
  })
}

test('matriz integrada dos painéis aprovados em desktop e celular', async ({ browser }) => {
  test.setTimeout(300000)
  await mkdir(output, { recursive: true })
  const manifest: object[] = []
  const errors: string[] = []
  for (const width of [1440, 390]) {
    const context = await seeded(browser, width, width === 1440 ? 1000 : 844)
    const page = await context.newPage()
    page.on('pageerror', (error) => errors.push(error.message))
    const prefix = width === 1440 ? 'desktop' : 'mobile'
    const routes = [
      ['inicio', '/'],
      ['detalhes', '/livros/2'],
      ['carrinho', '/carrinho'],
      ['checkout', '/checkout'],
      ['pedidos', '/pedidos?aprovado=1'],
      ['entrar', '/entrar'],
      ['criar-conta', '/criar-conta'],
      ['perfil', '/perfil'],
      ['configuracoes', '/configuracoes'],
      ['biblioteca', '/biblioteca'],
      ['menu-livro', '/biblioteca/1'],
      ['leitor', '/ler/1'],
      ['arquivo-local', '/ler/local'],
      ['pesquisa', '/?q=Marina'],
    ]
    for (const [name, route] of routes) {
      await page.goto(route)
      if (route === '/entrar' || route === '/criar-conta')
        await expect(
          page.getByRole('button', { name: 'Usar perfil de demonstração' }),
        ).toBeEnabled()
      else if (!route.startsWith('/ler/'))
        await expect(page.getByRole('banner')).toHaveAttribute('data-ready', 'true')
      else await expect(page.locator('.reader-shell')).toBeVisible()
      await capture(page, `${prefix}-${name}`, manifest)
      if (name === 'inicio') {
        const card = page.getByRole('main').locator('.shelf .book-card').first()
        await card.evaluate((el) =>
          window.scrollBy({ top: el.getBoundingClientRect().top - 180, behavior: 'instant' }),
        )
        await expect(page.locator('.catalog-page')).not.toHaveAttribute('data-scrolling', 'true')
        if (width === 1440) {
          await card.hover()
          await expect(card.getByTestId('book-quick-view')).toBeVisible()
        }
        await capture(page, `${prefix}-catalogo`, manifest)
      }
      if (name === 'perfil') {
        await page.getByRole('button', { name: 'Ver como visitante', exact: true }).click()
        await capture(page, `${prefix}-perfil-visitante`, manifest)
      }
      if (name === 'checkout') {
        await page.getByRole('radio', { name: /Cartão/ }).check()
        await capture(page, `${prefix}-checkout-cartao`, manifest)
      }
      if (name === 'configuracoes') {
        await expect(page.getByRole('button', { name: 'Leitura', exact: true })).toHaveCount(0)
        for (const tab of ['Conta', 'Compras', 'Suporte']) {
          await page.getByRole('button', { name: tab, exact: true }).click()
          if (tab === 'Suporte') {
            const answer = page.locator('details').first()
            if ((await answer.getAttribute('open')) === null)
              await answer.locator('summary').click()
            await expect(answer).toContainText('Meus livros')
          }
          await capture(page, `${prefix}-configuracoes-${tab.toLowerCase()}`, manifest)
        }
      }
      if (name === 'leitor') {
        await page.getByRole('button', { name: 'Alterar aparência' }).click()
        await capture(page, `${prefix}-leitor-aparencia`, manifest)
      }
      if (name === 'pesquisa') {
        await expect(page.getByRole('textbox', { name: 'Buscar no catálogo' })).toHaveValue(
          'Marina',
        )
        await page.getByRole('textbox', { name: 'Buscar no catálogo' }).fill('mar')
        await expect(page.locator('.search-suggestions')).toBeVisible()
        await capture(page, `${prefix}-sugestoes`, manifest)
      }
    }
    await context.close()
  }
  await writeFile(
    `${output}/manifest.json`,
    JSON.stringify({ captures: manifest, errors }, null, 2),
  )
  expect(errors).toEqual([])
})
