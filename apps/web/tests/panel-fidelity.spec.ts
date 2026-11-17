import { test, expect } from '@playwright/test'

test('cartão alinhado à borda mantém o fundo inteiro e o conteúdo centralizado', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('banner')).toHaveAttribute('data-ready', 'true')
  const shelf = page.getByRole('main').locator('.shelf').first()
  const card = shelf.locator('.book-card').nth(2)
  await card.evaluate((el) => {
    el.scrollIntoView({ block: 'start', inline: 'start', behavior: 'instant' })
    window.scrollBy({ top: -180, behavior: 'instant' })
  })
  await expect(page.locator('.catalog-page')).not.toHaveAttribute('data-scrolling', 'true')
  await card.hover()
  const panel = card.getByTestId('book-quick-view')
  await expect(panel).toBeVisible()
  const surface = (await panel.boundingBox())!
  const track = (await shelf.locator('.shelf-track').boundingBox())!
  expect(surface.x).toBeGreaterThanOrEqual(track.x)
  expect(surface.x + surface.width).toBeLessThanOrEqual(track.x + track.width)
  const cover = (await card.locator('.book-cover').boundingBox())!
  expect(Math.abs(cover.x + cover.width / 2 - surface.x - surface.width / 2)).toBeLessThan(1)
  await expect(card.locator('h3')).toHaveCSS('text-align', 'center')
  await expect(card.locator('p')).toHaveCSS('text-align', 'center')
  await expect(panel.locator('.book-price')).toHaveCSS('text-align', 'center')
  await expect(panel.getByRole('link', { name: 'Ver os detalhes' })).toHaveCSS(
    'background-color',
    'rgb(255, 245, 214)',
  )
})

test('favoritos opcionais podem ser removidos e continuam removidos ao recarregar', async ({
  page,
}) => {
  await page.goto('/entrar')
  await page.getByRole('button', { name: 'Usar perfil de demonstração' }).click()
  await page.goto('/configuracoes')
  await page.getByLabel('Livro favorito', { exact: true }).selectOption('0')
  await page.getByLabel('Autor favorito', { exact: true }).selectOption('')
  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click()
  await page.reload()
  await expect(page.getByLabel('Livro favorito', { exact: true })).toHaveValue('0')
  await expect(page.getByLabel('Autor favorito', { exact: true })).toHaveValue('')
  await page.goto('/perfil')
  await expect(
    page.getByText('Você ainda não escolheu um livro favorito.', { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByText('Você ainda não escolheu um autor favorito.', { exact: true }),
  ).toBeVisible()
})

test('prévia de perfil privado oculta identidade, favoritos e avaliações', async ({ page }) => {
  await page.goto('/entrar')
  await page.getByRole('button', { name: 'Usar perfil de demonstração' }).click()
  await page.goto('/configuracoes')
  await page.getByLabel(/^Nome no perfil/).fill('Leitora Privada')
  await page.getByLabel(/^Permitir visitas na prévia do perfil/).uncheck()
  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click()
  await page.goto('/perfil')
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { name: 'Leitora Privada', exact: true })).toBeVisible()
  await main.getByRole('button', { name: 'Ver como visitante', exact: true }).click()
  await expect(main.getByRole('heading', { name: 'Perfil privado', exact: true })).toBeVisible()
  await expect(main.getByText('Leitora Privada', { exact: true })).toHaveCount(0)
  await expect(main.locator('.restored-profile-avatar img')).toHaveCount(0)
  await expect(main.locator('.restored-profile-avatar')).not.toContainText('LP')
  await expect(main.locator('.restored-profile-favorites')).toHaveCount(0)
  await expect(main.getByRole('heading', { name: 'Avaliações', exact: true })).toHaveCount(0)
  await main.getByRole('button', { name: 'Voltar ao meu perfil', exact: true }).click()
  await expect(main.getByRole('heading', { name: 'Leitora Privada', exact: true })).toBeVisible()
})
