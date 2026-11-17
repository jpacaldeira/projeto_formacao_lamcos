import { test, expect } from '@playwright/test'
import { initialState, STORAGE_KEY } from '../src/lib/demo-state'
import path from 'node:path'
test.beforeEach(async ({ page }) => {
  await page.addInitScript(({ key, state }) => localStorage.setItem(key, JSON.stringify(state)), {
    key: STORAGE_KEY,
    state: { ...initialState(), signedIn: true },
  })
  await page.goto('/ler/local')
})
test('PDF local renderiza e acompanha largura menor', async ({ page }) => {
  await page.locator('input[type=file]').setInputFiles(path.join(__dirname, 'fixtures/amostra.pdf'))
  await expect(page.locator('canvas')).toBeVisible()
  await expect
    .poll(() => page.locator('canvas').evaluate((c) => (c as HTMLCanvasElement).width))
    .toBeGreaterThan(0)
  await expect(page.getByText('Página 1 de 1', { exact: true })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 900 })
  await expect
    .poll(() => page.locator('canvas').evaluate((c) => c.getBoundingClientRect().width))
    .toBeLessThan(390)
  await expect(page.locator('main').getByRole('alert')).toHaveCount(0)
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
