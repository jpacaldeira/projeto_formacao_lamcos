import { test, expect } from '@playwright/test'
import path from 'node:path'
test.beforeEach(async ({ page }) => {
  await page.goto('/ler/local')
})
test('PDF local renderiza e acompanha largura menor', async ({ page }) => {
  await page.locator('input[type=file]').setInputFiles(path.join(__dirname, 'fixtures/amostra.pdf'))
  await expect(page.locator('.pdf-page > canvas')).toBeVisible()
  await expect
    .poll(() => page.locator('.pdf-page > canvas').evaluate((c) => (c as HTMLCanvasElement).width))
    .toBeGreaterThan(0)
  await expect(page.getByText('Página 1 de 1', { exact: true })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 900 })
  await expect
    .poll(() => page.locator('.pdf-page > canvas').evaluate((c) => c.getBoundingClientRect().width))
    .toBeLessThan(390)
  await expect(page.locator('main').getByRole('alert')).toHaveCount(0)
})
test('PDF local navega por teclado e troca o indicador entre porcentagem e páginas', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('input[type=file]').setInputFiles(
    path.join(__dirname, '../../backend/database/fixtures/public-domain/orelha-dp-alienista.pdf'),
  )
  await expect(page.locator('.reader-percentage')).toHaveText('0%')
  await expect(page.locator('.storage-alert')).toHaveCount(0)
  await page.getByRole('button', { name: 'Próxima página', exact: true }).click()
  await expect(page.getByLabel('Página 2 do PDF')).toBeVisible()
  await expect(page.locator('.reader-percentage')).not.toHaveText('0%')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByLabel('Página 3 do PDF')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByLabel('Página 2 do PDF')).toBeVisible()
  await page.getByRole('button', { name: 'Alterar aparência' }).click()
  await page.getByLabel('Indicador de leitura').selectOption('pages')
  await page.getByRole('button', { name: 'Fechar painel' }).click()
  await expect(page.locator('.reader-percentage')).toHaveText('2/72')
  await expect(page.getByRole('button', { name: 'Marcar página' })).toHaveCount(0)
})

test('PDF volta ao trecho rolado ao sair da tela cheia', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 650 })
  await page.locator('input[type=file]').setInputFiles(
    path.join(__dirname, '../../backend/database/fixtures/public-domain/orelha-dp-alienista.pdf'),
  )
  await expect(page.locator('.reader-percentage')).toHaveText('0%')
  const area = page.locator('.local-render-area')
  await area.evaluate((element) => { element.scrollTop = 150 })
  await expect.poll(() => area.evaluate((element) => element.scrollTop)).toBe(150)
  await page.getByRole('button', { name: 'Entrar em tela cheia', exact: true }).click()
  await expect.poll(() => area.evaluate((element) => element.scrollHeight - element.clientHeight))
    .toBeLessThanOrEqual(2)
  await page.getByRole('button', { name: 'Sair da tela cheia', exact: true }).click()
  await expect.poll(() => area.evaluate((element) => element.scrollTop)).toBeGreaterThanOrEqual(149)
  await expect(page.getByLabel('Página 1 do PDF')).toBeVisible()
})

test.describe('leitor de arquivos no toque', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('bordas viram páginas no toque e PDF cabe com o celular deitado', async ({ page }) => {
    await page.locator('input[type=file]').setInputFiles(
      path.join(__dirname, '../../backend/database/fixtures/public-domain/orelha-dp-alienista.pdf'),
    )
    const next = page.locator('.reader-page-edge.is-next')
    const previous = page.locator('.reader-page-edge.is-previous')
    await next.tap()
    await expect(page.getByLabel('Página 2 do PDF')).toBeVisible()
    await expect(page.locator('.reader-percentage')).not.toHaveText('0%')
    await page.setViewportSize({ width: 844, height: 390 })
    const area = page.locator('.local-render-area')
    await expect.poll(() => area.evaluate((element) => element.scrollHeight - element.clientHeight))
      .toBeLessThanOrEqual(2)
    await expect(page.getByLabel('Página 2 do PDF')).toBeVisible()
    await previous.tap()
    await expect(page.getByLabel('Página 1 do PDF')).toBeVisible()
    await expect(page.locator('.reader-percentage')).toHaveText('0%')
  })
})

test('EPUB local mostra texto com scripts desabilitados e tema alterável', async ({ page }) => {
  await page.evaluate(() => {
    ;(window as unknown as { unsafeScript: boolean }).unsafeScript = false
    window.addEventListener('message', (e) => {
      if (e.data === 'unsafe-script-ran')
        (window as unknown as { unsafeScript: boolean }).unsafeScript = true
    })
  })
  await page
    .locator('input[type=file]')
    .setInputFiles(path.join(__dirname, 'fixtures/amostra.epub'))
  const frame = page.frameLocator('.local-render-area iframe')
  await expect(frame.getByRole('heading', { name: 'O jardim de teste' })).toBeVisible()
  expect(
    await page.evaluate(() => (window as unknown as { unsafeScript: boolean }).unsafeScript),
  ).toBe(false)
  await expect(page.locator('.local-render-area iframe')).not.toHaveAttribute(
    'sandbox',
    /allow-scripts/,
  )
  await page.getByRole('button', { name: 'Alterar aparência' }).click()
  await page.getByRole('button', { name: /Orelha$/ }).click()
  await page.keyboard.press('Escape')
  await expect(frame.locator('body')).toHaveCSS('background-color', 'rgb(27, 27, 40)')
  const selection = await frame.getByRole('heading', { name: 'O jardim de teste' })
    .evaluate((node) => node.ownerDocument.defaultView!.getComputedStyle(node, '::selection').backgroundColor)
  expect(selection).toBe('rgb(166, 151, 191)')
})
test('EPUB inválido sai do carregamento e permite tentar outro arquivo', async ({ page }) => {
  await page
    .locator('input[type=file]')
    .setInputFiles(path.join(__dirname, 'fixtures/invalido.epub'))
  await expect(page.locator('main').getByRole('alert')).toContainText('Não foi possível')
  await expect(page.getByText('Abrindo arquivo…')).toHaveCount(0)
  await page
    .locator('input[type=file]')
    .setInputFiles(path.join(__dirname, 'fixtures/amostra.epub'))
  await expect(
    page
      .frameLocator('.local-render-area iframe')
      .getByRole('heading', { name: 'O jardim de teste' }),
  ).toBeVisible()
})
