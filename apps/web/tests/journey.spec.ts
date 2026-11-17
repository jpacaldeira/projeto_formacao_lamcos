import { test, expect, type Page } from '@playwright/test'
import { initialState, STORAGE_KEY } from '../src/lib/demo-state'
import { mkdir } from 'node:fs/promises'
const screenshots = '.impeccable/review'
test('toque: preço e detalhes disponíveis sem passar o mouse', async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: process.env.ORELHA_TEST_URL ?? 'http://127.0.0.1:3210',
    viewport: { width: 390, height: 1000 },
    isMobile: true,
    hasTouch: true,
  })
  try {
    const page = await context.newPage()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const card = page.locator('.book-card').first()
    await card.scrollIntoViewIfNeeded()
    await expect(card.locator('.book-reveal')).toHaveCSS('opacity', '1')
    await expect(card.locator('.book-reveal')).toHaveCSS('clip-path', 'none')
    await expect(card.getByRole('link', { name: 'Ver os detalhes' })).toBeVisible()
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    await page.screenshot({ path: `${screenshots}/390-touch-catalogo.png`, animations: 'disabled' })
    await expect(card.locator('.book-reveal')).toHaveCSS('opacity', '1')
    await expect(card.locator('.book-reveal')).toHaveCSS('clip-path', 'none')
    await card.getByRole('link', { name: 'Ver os detalhes' }).tap()
    await expect(page).toHaveURL(/livros\/1$/)
  } finally {
    await context.close()
  }
})
test('ações com fundo creme preservam texto escuro e capa conserva sua tinta', async ({ page }) => {
  await page.goto('/livros/2')
  await expect(page.getByRole('link', { name: 'Comprar agora', exact: true })).toHaveCSS(
    'color',
    'rgb(37, 37, 51)',
  )
  await signin(page)
  await page.goto('/perfil')
  const ink = await page
    .locator('.restored-profile-favorites .book-cover')
    .evaluate((el) => getComputedStyle(el).color)
  await expect(page.locator('.restored-profile-favorites .cover-name')).toHaveCSS('color', ink)
  await page.goto('/ler/1')
  await page.getByRole('button', { name: 'Abrir notas e marcadores' }).click()
  await page.getByLabel(/Nota para a página/).fill('Nota para conferir contraste.')
  const saveNote = page.getByRole('button', { name: 'Salvar nota', exact: true })
  await expect(saveNote).toHaveCSS('background-color', 'rgb(36, 51, 75)')
  await expect(saveNote).toHaveCSS('color', 'rgb(242, 232, 209)')
})
async function signin(page: Page) {
  await page.goto('/entrar')
  await page.getByRole('button', { name: 'Usar perfil de demonstração' }).click()
  await expect(page).toHaveURL(/biblioteca/)
}
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}
test('jornada completa: detalhe, carrinho, recusa, aprovação 3x e persistência', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/livros/2')
  await page.getByRole('button', { name: 'Adicionar ao carrinho', exact: true }).click()
  await page.getByRole('link', { name: 'Carrinho, 1 livros' }).click()
  await page.getByRole('link', { name: 'Finalizar compra' }).click()
  await expect(page).toHaveURL(/entrar/)
  await page.getByRole('button', { name: 'Usar perfil de demonstração' }).click()
  await expect(page).toHaveURL(/checkout/)
  await page.getByRole('radio', { name: /Cartão/ }).check()
  await page.getByLabel('Resultado da simulação').selectOption('declined')
  await page.getByRole('button', { name: 'Confirmar compra simulada' }).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('recusado')
  await page.getByLabel('Resultado da simulação').selectOption('approved')
  await page.getByRole('button', { name: 'Confirmar compra simulada' }).click()
  await expect(page).toHaveURL(/pedidos/)
  await expect(page.locator('.orders-entry-footer')).toContainText('3x sem juros')
  await page.getByRole('link', { name: 'Ir para meus livros' }).click()
  await page.getByRole('link', { name: 'Ver meu livro: Depois da última estação' }).click()
  await expect(page).toHaveURL(/biblioteca\/2$/)
  await expect(page.getByRole('link', { name: 'Começar leitura' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Começar leitura' })).toBeVisible()
  expect(errors).toEqual([])
})
test('biblioteca abre menu, avalia, baixa amostra e só depois entra no leitor', async ({
  page,
}) => {
  await signin(page)
  await page.getByRole('link', { name: 'Ver meu livro: O jardim das horas' }).click()
  await expect(page.locator('.reader-shell')).toHaveCount(0)
  await page.getByRole('button', { name: '4 estrelas', exact: true }).click()
  await page.getByLabel('Comentário (opcional)').fill('Minha avaliação de teste.')
  await page.getByRole('button', { name: 'Salvar avaliação' }).click()
  await expect(page.getByRole('status')).toContainText(/avaliação.*salva/i)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar amostra (.txt)' }).click()
  expect((await download).suggestedFilename()).toMatch(/\.txt$/)
  await page.getByRole('link', { name: 'Continuar leitura' }).click()
  await expect(page).toHaveURL(/ler\/1/)
  await expect(page.locator('.site-header')).toHaveCount(0)
  await page.getByRole('button', { name: 'Alterar aparência' }).click()
  for (const name of ['Orelha', 'Branco', 'Preto', 'Papel']) {
    await page.getByRole('button', { name: new RegExp(name + '$') }).click()
    await expect(page.locator('.reader-shell')).toHaveAttribute(
      'data-theme',
      name === 'Orelha'
        ? 'blue'
        : name === 'Branco'
          ? 'white'
          : name === 'Preto'
            ? 'black'
            : 'paper',
    )
  }
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Alterar aparência' })).toBeFocused()
  await page.getByRole('button', { name: 'Marcar página', exact: true }).click()
  await page.getByRole('button', { name: 'Abrir notas e marcadores' }).click()
  await page.getByLabel(/Nota para a página/).fill('Voltar neste trecho.')
  await page.getByRole('button', { name: 'Salvar nota' }).click()
  await expect(page.getByText('Voltar neste trecho.')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Próxima página', exact: true }).click()
  await page.getByRole('link', { name: 'Voltar ao menu do livro' }).click()
  await expect(page.locator('.owned-reading-summary')).toContainText('%')
  await expect(page.getByRole('link', { name: 'Continuar leitura' })).toBeVisible()
})
test('login impede retorno externo e não persiste senha', async ({ page }) => {
  await page.goto('/criar-conta?voltar=https://example.com')
  await page.getByLabel('Nome completo', { exact: true }).fill('Leitor de Teste')
  await page.getByLabel('E-mail', { exact: true }).fill('teste@example.com')
  await page.getByLabel('Senha de teste', { exact: true }).fill('SenhaFicticia987')
  await page.getByLabel('Confirmar senha', { exact: true }).fill('OutraSenha987')
  await page.getByRole('button', { name: 'Criar conta de demonstração' }).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('iguais')
  await page.getByLabel('Confirmar senha', { exact: true }).fill('SenhaFicticia987')
  await page.getByRole('button', { name: 'Criar conta de demonstração' }).click()
  await expect(page).toHaveURL(/biblioteca/)
  const storage = await page.evaluate(() => JSON.stringify(localStorage))
  expect(storage).not.toContain('SenhaFicticia987')
  expect(storage).not.toContain('password')
})
test('configurações propagam perfil e favoritos entre telas', async ({ page }) => {
  await signin(page)
  await page.goto('/configuracoes')
  await page.getByLabel(/^Nome no perfil/).fill('Ana Leitora')
  await page.getByLabel('Livro favorito', { exact: true }).selectOption('8')
  await page.getByRole('button', { name: 'Salvar alterações' }).click()
  await page.getByRole('link', { name: 'Voltar ao perfil' }).click()
  await expect(page.getByRole('heading', { name: 'Ana Leitora' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'A biblioteca dos ventos' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Ana Leitora' })).toBeVisible()
})
test('URLs diretas não abrem leitor de livro não adquirido', async ({ page }) => {
  await signin(page)
  await page.goto('/ler/2')
  await expect(page.getByText('Este livro ainda não está na sua biblioteca')).toBeVisible()
  await expect(page.locator('.reader-page')).toHaveCount(0)
  expect(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).progress['2'], STORAGE_KEY),
  ).toBeUndefined()
})
test('sair do checkout durante a simulação cancela a compra pendente', async ({ page }) => {
  await signin(page)
  await page.goto('/livros/2')
  await page.getByRole('button', { name: 'Adicionar ao carrinho', exact: true }).click()
  await page.goto('/checkout')
  await page.getByRole('button', { name: 'Confirmar compra simulada' }).click()
  await page
    .getByRole('navigation', { name: 'Localização' })
    .getByRole('link', { name: 'Voltar ao carrinho' })
    .click()
  await page.waitForTimeout(800)
  await expect(page).toHaveURL(/carrinho$/)
  expect(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).orders.length, STORAGE_KEY),
  ).toBe(0)
})
test('livro inicial adquirido não oferece compra vazia a visitantes', async ({ page }) => {
  await page.goto('/livros/1')
  await expect(
    page.getByRole('button', { name: 'Adicionar ao carrinho', exact: true }),
  ).toHaveCount(0)
  await page.getByRole('link', { name: 'Ver na minha biblioteca' }).click()
  await expect(page).toHaveURL(/entrar/)
  await page.getByRole('button', { name: 'Usar perfil de demonstração' }).click()
  await expect(page).toHaveURL(/biblioteca\/1$/)
})
test('abrir aparência não desfaz uma leitura concluída', async ({ page }) => {
  await signin(page)
  await page.goto('/ler/1')
  await page.getByLabel('Posição no livro').fill('10')
  await expect(page.locator('.reader-percentage')).toHaveText('100%')
  await page.getByRole('button', { name: 'Alterar aparência' }).click()
  await expect(page.locator('.reader-percentage')).toHaveText('100%')
  await page.keyboard.press('Escape')
  await expect(page.locator('.reader-percentage')).toHaveText('100%')
})
test('busca agrupada navega por livro e busca aproximada', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('textbox', { name: 'Buscar no catálogo', exact: true }).fill('Marina')
  await expect(
    page.locator('#search-suggestions').getByRole('heading', { name: 'Autores' }),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#search-suggestions')).toHaveCount(0)
  await page.goto('/?q=jardm')
  await expect(page.getByRole('heading', { name: 'O jardim das horas', exact: true })).toBeVisible()
})
test('desktop e mobile: capturas, overflow, leitor e movimento reduzido', async ({ page }) => {
  test.setTimeout(120000)
  await mkdir(screenshots, { recursive: true })
  await page.addInitScript(({ data, key }) => localStorage.setItem(key, JSON.stringify(data)), {
    data: { ...initialState(), signedIn: true },
    key: STORAGE_KEY,
  })
  const routes = [
    '/',
    '/livros/2',
    '/carrinho',
    '/entrar',
    '/perfil',
    '/configuracoes',
    '/biblioteca',
    '/biblioteca/1',
    '/ler/1',
  ]
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    for (const path of routes) {
      await page.goto(path)
      await expect(page.getByRole('main')).toBeVisible()
      await expect(page.locator('.skeleton')).toHaveCount(0)
      await noOverflow(page)
      if (width !== 320)
        await page.screenshot({
          path: `${screenshots}/${width}-${path === '/' ? 'catalogo' : path.replaceAll('/', '-').slice(1)}.png`,
          fullPage: true,
        })
    }
  }
  await page.goto('/ler/1')
  await page.getByRole('button', { name: 'Alterar aparência' }).click()
  await expect(page.getByRole('button', { name: /Papel$/ })).toBeVisible()
  await noOverflow(page)
  await page.screenshot({ path: `${screenshots}/320-reader-appearance.png`, fullPage: true })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(
    await page.locator('.reader-pages').evaluate((el) => getComputedStyle(el).animationName),
  ).toBe('none')
})
