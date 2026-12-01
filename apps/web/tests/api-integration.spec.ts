import { readFile, mkdir } from 'node:fs/promises'
import filePath from 'node:path'
import { test, expect, type Page } from '@playwright/test'
import JSZip from 'jszip'
import { createServer, type Server } from 'node:http'
import { normalize } from '../src/lib/utils'

let upstream: Server
let ownReview = false
let variedCatalog = false
let publicReader = false
let adminCommerce = false
let archivedBook = false
let adminBookStatus = 'draft'
let accessBlockReason: string | null = null
let savedProgress: { position: string; percentage: number; updatedAt: string } | null = null
let progressWrites = 0
let readerEpub: Buffer | undefined
let readerFormat: 'epub' | 'pdf' = 'epub'
let failReaderFileOnce = false
let storedAnnotations: {
  id: number
  type: 'bookmark' | 'highlight'
  startPosition: string
  endPosition: string | null
  highlightedText: string | null
  color: string
  note: string | null
}[] = []
let owned = false
let expireLibrary = false
let privateLibrary = false
let order: Record<string, unknown> | null = null
const token = 'test-only-secret-token'
const book = {
  id: 41,
  title: 'Livro do banco',
  averageRating: 4.5,
  synopsis: 'Sinopse do catálogo real',
  price: 19.9,
  promoPrice: null,
  format: 'epub',
  pageCount: 90,
  publicationYear: 2024,
  language: 'pt-BR',
  publisher: 'Editora',
  coverUrl: null,
  hasEbook: true,
  authors: [{ id: 7, name: 'Autora real', photoUrl: null }],
  categories: [{ id: 8, name: 'Romance' }],
  createdAt: '2026-10-01T00:00:00Z',
}
const newlyPublished = {
  ...book, id: 78, title: 'História recém-publicada', price: 9.99,
  authors: [{ id: 20, name: 'Outra pessoa' }],
}
const catalogCategories = [
  { id: 8, name: 'Romance' },
  { id: 9, name: 'Fantasia' },
  { id: 10, name: 'Mistério' },
]
const user = {
  id: 9,
  fullName: 'Leitora API',
  email: 'api@example.com',
  role: 'reader',
  createdAt: '2026-11-18T10:00:00Z',
  avatarUrl: '/api/v1/users/9/avatar',
  favoriteBookId: null,
  favoriteAuthorId: null,
  isPublic: false,
  showReadCount: true,
}
test.beforeAll(async () => {
  upstream = createServer(async (req, res) => {
    let text = ''
    for await (const chunk of req) text += chunk
    const url = new URL(req.url!, 'http://api')
    const path = url.pathname
    const send = (status: number, data: unknown) => {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(data))
    }
    const list = (data: unknown[]) => send(200, { data, metadata: { currentPage: 1, lastPage: 1 } })
    if (path === '/api/v1/catalog/books') {
      const books = variedCatalog
        ? Array.from({ length: 30 }, (_, index) => ({
            ...book,
            id: 41 + index,
            title: index ? 'História ' + index : book.title,
            averageRating: index ? null : book.averageRating,
            promoPrice: index === 1 ? 9.99 : null,
            createdAt: new Date(Date.UTC(2026, 9, index + 1)).toISOString(),
            categories: [catalogCategories[index % catalogCategories.length]],
          }))
        : [book]
      const min = url.searchParams.get('minPrice')
      const max = url.searchParams.get('maxPrice')
      const snapshot = variedCatalog && (min !== null || max !== null) ? [...books, newlyPublished] : books
      const authorId = url.searchParams.get('authorId')
      const categoryId = url.searchParams.get('categoryId')
      const term = normalize(url.searchParams.get('search') ?? '')
      const currentPage = Number(url.searchParams.get('page') ?? 1)
      const perPage = Number(url.searchParams.get('perPage') ?? 20)
      const found = snapshot.filter((entry) =>
        (min === null || (entry.promoPrice ?? entry.price) >= Number(min)) &&
        (max === null || (entry.promoPrice ?? entry.price) <= Number(max)) &&
        (!authorId || entry.authors.some(({ id }) => id === Number(authorId))) &&
        (!categoryId || entry.categories.some(({ id }) => id === Number(categoryId))) &&
        [entry.title, ...entry.authors.map(({ name }) => name), ...entry.categories.map(({ name }) => name)]
          .some((text) => normalize(text).includes(term)),
      )
      return send(200, {
        data: found.slice((currentPage - 1) * perPage, currentPage * perPage),
        metadata: { currentPage, lastPage: Math.max(1, Math.ceil(found.length / perPage)), total: found.length },
      })
    }
    if (path === '/api/v1/catalog/books/41')
      return send(200, { data: { ...book, averageRating: 4.67 } })
    if (path === '/api/v1/catalog/books/42' && variedCatalog)
      return send(200, { data: { ...book, id: 42, averageRating: null } })
    if (path === '/api/v1/catalog/books/78' && variedCatalog)
      return send(200, { data: newlyPublished })
    if (path === '/api/v1/catalog/books/41/reviews')
      return list(ownReview ? [{ id: 301, rating: 5, comment: 'Minha avaliação' }] : [])
    if (path === '/api/v1/catalog/authors') return list([{ id: 7, name: 'Autora real' }])
    if (path === '/api/v1/catalog/categories') return list(variedCatalog ? catalogCategories : book.categories)
    if (path === '/api/v1/readers/9') {
      if (!publicReader) return send(404, { code: 'READER_NOT_FOUND' })
      return send(200, { data: {
        id: user.id,
        fullName: user.fullName,
        avatarUrl: '/api/v1/readers/9/avatar',
        createdAt: user.createdAt,
        favoriteBook: book,
        favoriteAuthor: book.authors[0],
        readCount: null,
        reviews: [{
          bookId: newlyPublished.id,
          bookTitle: newlyPublished.title,
          bookAuthor: newlyPublished.authors[0].name,
          bookCoverUrl: '/uploads/book-covers/profile-test.png',
          rating: 4,
          comment: 'Uma avaliação pública.',
        }],
      } })
    }
    if ((publicReader && path === '/api/v1/readers/9/avatar') ||
        path === '/uploads/book-covers/profile-test.png') {
      res.writeHead(200, { 'Content-Type': 'image/png' })
      return res.end(Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lS8AAAAASUVORK5CYII=',
        'base64',
      ))
    }
    if (path === '/api/v1/auth/login') {
      if (JSON.parse(text).password !== 'valid-password')
        return send(401, { code: 'INVALID_CREDENTIALS', message: 'E-mail ou senha inválidos.' })
      return send(200, { data: { user, token } })
    }
    if (req.headers.authorization !== `Bearer ${token}`)
      return send(401, { message: 'Não autenticado' })
    const adminBook = {
      ...book, status: adminBookStatus,
      authorIds: [7], categoryIds: [8], hasEbook: false, accessBlockReason,
    }
    if (path === '/api/v1/books') {
      const deleted = url.searchParams.get('deleted') === 'true'
      if (deleted !== archivedBook) return list([])
      const status = url.searchParams.get('status')
      return list(!status || status === adminBookStatus ? [adminBook] : [])
    }
    if (path === '/api/v1/books/41/restore' && req.method === 'POST') {
      archivedBook = false
      adminBookStatus = 'unavailable'
      return send(200, { data: { ...adminBook, status: 'unavailable' } })
    }
    if (path === '/api/v1/books/41/block-access' && req.method === 'POST') {
      adminBookStatus = 'unavailable'
      accessBlockReason = JSON.parse(text).reason
      return send(200, { data: { ...adminBook, status: 'unavailable', accessBlockReason } })
    }
    if (path === '/api/v1/books/41/unblock-access' && req.method === 'POST') {
      accessBlockReason = null
      return send(200, { data: { ...adminBook, accessBlockReason } })
    }
    if (path === '/api/v1/books/upload-limits') return send(200, { data: { ebookMaxSizeMb: 20 } })
    if (path === '/api/v1/books/ebook-metadata' && req.method === 'POST') {
      if (!text.includes('name="ebook"')) return send(422, { message: 'Arquivo ausente.' })
      return send(200, { data: {
        title: 'O Alienista', pageCount: 72, authors: ['Assis, Machado de', 'Nome a conferir'],
        matchedAuthors: [{ id: 88, name: 'Machado de Assis' }], unresolvedAuthors: ['Nome a conferir'],
      } })
    }
    if (path === '/api/v1/books/41/ebook' && req.method === 'POST') {
      if (!text.includes('name="ebook"') || !text.includes('%PDF-1.4'))
        return send(422, { message: 'O e-book é inválido.' })
      await new Promise((resolve) => setTimeout(resolve, 1800))
      return send(200, { data: { ...book, hasEbook: true, format: 'pdf' } })
    }
    if (path === '/api/v1/books/41/cover' && req.method === 'POST')
      return send(422, { message: 'A capa é inválida.' })
    if (path === '/api/v1/users/9/avatar') {
      res.writeHead(200, { 'Content-Type': 'image/png' })
      res.end(
        Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lS8AAAAASUVORK5CYII=',
          'base64',
        ),
      )
      return
    }
    if (ownReview && path === '/api/v1/library/41/review')
      return send(200, { data: { id: 301, rating: 5, comment: 'Minha avaliação' } })
    if (path === '/api/v1/account/profile') {
      const profile = publicReader ? {
        ...user, isPublic: true, favoriteBookId: book.id, favoriteAuthorId: book.authors[0].id,
        favoriteAuthorName: book.authors[0].name,
      } : user
      return send(200, { data: profile })
    }
    if (path === '/api/v1/account/logout') return send(200, { message: 'ok' })
    if (path === '/api/v1/library') {
      const entry = {
        book: { ...book, accessSuspended: Boolean(accessBlockReason) },
        progress: savedProgress,
        ...(new URL(req.url!, 'http://api').searchParams.has('includeReviews') && {
          review: ownReview ? { id: 301, rating: 5, comment: 'Minha avaliação' } : null,
        }),
      }
      if (expireLibrary) return send(401, { message: 'Sessão inválida' })
      return list(
        privateLibrary
          ? [{ book: { ...book, id: 42, title: 'Edição privada' } }]
          : owned
            ? [entry]
            : [],
      )
    }
    if (path === '/api/v1/orders' && req.method === 'POST') {
      const input = JSON.parse(text)
      const count = input.paymentMethod === 'pix' ? 1 : input.paymentInstallments
      const amounts = Array.from(
        { length: count },
        (_, i) => Math.floor(1990 / count) + (i < 1990 % count ? 1 : 0),
      )
      order = {
        id: 12,
        orderNumber: 'PED-12',
        status: 'pending',
        totalAmount: 19.9,
        paymentMethod: input.paymentMethod,
        paymentInstallments: count,
        payments: amounts,
        items: [{ bookId: 41, unitPrice: 19.9 }],
        createdAt: '2026-11-18T10:00:00Z',
      }
      return send(201, { data: order })
    }
    if (path === '/api/v1/orders/12/simulate-payment') {
      owned = JSON.parse(text).outcome === 'approved'
      order = { ...order, status: owned ? 'paid' : 'refused' }
      return send(200, { data: order })
    }
    if (adminCommerce) {
      const account = { name: 'Cliente do pedido', active: true }
      const reference = { title: book.title, status: 'published' }
      const purchase = {
        id: 91, orderNumber: 'ORD-TESTE-91', userId: 52, account,
        status: 'paid', totalAmount: 19.9, payments: [1990], paymentMethod: 'pix',
        createdAt: '2026-11-20T12:00:00Z',
        items: [{ bookId: book.id, book: reference, unitPrice: 19.9 }],
      }
      if (path === '/api/v1/licenses') return list([{
        id: 78, userId: 52, account, bookId: book.id, book: reference,
        origin: 'purchase', status: 'active', orderId: 91, grantedAt: purchase.createdAt,
      }])
      if (path === '/api/v1/orders/91') return send(200, { data: purchase })
      if (path === '/api/v1/orders/91/refund' && req.method === 'POST') return send(200, {
        data: { ...purchase, status: 'refunded', refundReason: JSON.parse(text).reason },
      })
      if (path === '/api/v1/orders') return list([purchase])
    }
    if (path === '/api/v1/orders') return list(order ? [order] : [])
    if (path === '/api/v1/library/41/access' && accessBlockReason)
      return send(403, { code: 'BOOK_ACCESS_SUSPENDED', message: 'O acesso a este livro está suspenso.' })
    if (path === '/api/v1/library/41/access')
      return send(200, {
        data: {
          url: '/api/v1/library/41/file?userId=9&signature=test-signature',
          format: readerFormat,
          progress: savedProgress,
        },
      })
    if (path === '/api/v1/library/41/file') {
      if (failReaderFileOnce) {
        failReaderFileOnce = false
        return send(503, { message: 'Arquivo temporariamente indisponível.' })
      }
      const query = new URL(req.url!, 'http://api').searchParams
      if (query.get('userId') !== '9' || query.get('signature') !== 'test-signature')
        return send(403, { message: 'Assinatura inválida' })
      res.writeHead(200, { 'Content-Type': readerFormat === 'pdf' ? 'application/pdf' : 'application/epub+zip' })
      const fixture = await readFile(filePath.join(__dirname, `fixtures/amostra.${readerFormat}`))
      res.end(readerFormat === 'epub' ? readerEpub ?? fixture : fixture)
      return
    }
    if (path === '/api/v1/library/41/progress' && req.method === 'PUT') {
      progressWrites++
      const data = JSON.parse(text)
      savedProgress = {
        position: data.position,
        percentage: data.percentage,
        updatedAt: new Date().toISOString(),
      }
      return send(200, { data: savedProgress })
    }
    if (path === '/api/v1/library/41/annotations') {
      if (req.method === 'POST') {
        const item = { ...JSON.parse(text), id: 81 }
        if (storedAnnotations.some((mark) => mark.startPosition === item.startPosition &&
          mark.endPosition === item.endPosition && mark.type === 'highlight'))
          return send(409, { message: 'Este trecho já está destacado.' })
        storedAnnotations.push(item)
        return send(201, { data: item })
      }
      return list(storedAnnotations)
    }
    if (path === '/api/v1/library/41/annotations/81' && req.method === 'DELETE') {
      storedAnnotations = storedAnnotations.filter(({ id }) => id !== 81)
      return send(204, null)
    }
    if (path.match(/^\/api\/v1\/library\/\d+\/(progress|review)$/)) return send(200, { data: null })
    return send(404, { message: 'Não encontrado' })
  })
  const upstreamPort = Number(process.env.ORELHA_TEST_API_PORT ?? 3318)
  await new Promise<void>((resolve) => upstream.listen(upstreamPort, '127.0.0.1', resolve))
})
test.beforeEach(() => {
  user.role = 'reader'
  owned = false
  ownReview = false
  variedCatalog = false
  publicReader = false
  adminCommerce = false
  archivedBook = false
  adminBookStatus = 'draft'
  accessBlockReason = null
  savedProgress = null
  progressWrites = 0
  readerEpub = undefined
  readerFormat = 'epub'
  failReaderFileOnce = false
  storedAnnotations = []
  expireLibrary = false
  privateLibrary = false
  order = null
})
test.afterAll(async () => {
  await new Promise<void>((resolve, reject) =>
    upstream.close((error) => (error ? reject(error) : resolve())),
  )
})

test('proxy protege sessão, origem e rotas privadas', async ({ request, baseURL }) => {
  expect((await request.get('/api/backend/account/profile')).status()).toBe(401)
  expect(
    (
      await request.post('/api/backend/auth/login', {
        headers: { Origin: 'https://outro.example' },
        data: { email: user.email, password: 'valid-password' },
      })
    ).status(),
  ).toBe(403)
  expect((await request.get('/api/backend/users')).status()).toBe(401)
  expect((await request.get('/api/backend/rota-desconhecida')).status()).toBe(404)
  const login = await request.post('/api/backend/auth/login', {
    headers: { Origin: baseURL! },
    data: { email: user.email, password: 'valid-password' },
  })
  expect(login.status()).toBe(200)
  expect(await login.text()).not.toContain(token)
  expect(login.headers()['set-cookie']).toMatch(/HttpOnly/i)
  expect((await request.get('/api/backend/account/profile')).status()).toBe(200)
  await request.post('/api/backend/account/logout', { headers: { Origin: baseURL! } })
  expect((await request.get('/api/backend/account/profile')).status()).toBe(401)
})

test('catálogo e login reais no navegador sem sessão falsa no storage', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Livro do banco' }).first()).toBeVisible()
  await page.goto('/entrar')
  await page.getByLabel('E-mail', { exact: true }).fill(user.email)
  await page.getByLabel('Senha', { exact: true }).fill('valid-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/biblioteca/)
  await page.reload()
  await expect(page.getByRole('heading', { name: /Meus livros/ })).toBeVisible()
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(token)
  expect(await page.evaluate(() => document.cookie)).not.toContain(token)
})

test('detalhe exibe a média do catálogo junto ao autor e leva às avaliações', async ({ page }) => {
  variedCatalog = true
  await page.goto('/livros/41')

  const rating = page.getByRole('link', { name: /Nota média 4,67 de 5/ })
  await expect(rating).toHaveText('4,67 / 5')
  await expect(rating).toBeInViewport()
  await rating.click()
  await expect(page).toHaveURL(/#reviews-title$/)
  await expect(page.getByRole('heading', { name: 'Avaliações dos leitores' })).toBeInViewport()

  await page.goto('/livros/42')
  await expect(page.getByText('Sem avaliações', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /Nota média/ })).toHaveCount(0)
})

test('faixa de preço usa a API, preserva a busca e aceita centavos com vírgula', async ({ page }) => {
  variedCatalog = true
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?q=historia')
  const results = page.locator('.search-grid')
  const minimum = page.getByRole('textbox', { name: 'Mínimo (R$)' })
  const maximum = page.getByRole('textbox', { name: 'Máximo (R$)' })
  const apply = page.getByRole('button', { name: 'Aplicar filtro' })
  await expect(results.getByRole('heading', { name: 'História 2', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

  await minimum.fill('15')
  await maximum.fill('9,99')
  await apply.click()
  await expect(page.getByRole('alert').filter({ hasText: 'O preço mínimo' })).toBeVisible()
  await expect(page).toHaveURL(/\?q=historia$/)

  await minimum.fill('0')
  const request = page.waitForRequest((req) =>
    req.url().includes('/api/backend/catalog/books?') &&
    new URL(req.url()).searchParams.get('maxPrice') === '9.99',
  )
  await apply.click()
  expect(new URL((await request).url()).searchParams.get('minPrice')).toBe('0')
  await expect(page).toHaveURL(/\?q=historia&minPrice=0&maxPrice=9\.99$/)
  await expect(results.getByRole('heading')).toHaveCount(2)
  await expect(results.getByRole('heading', { name: 'História 1', exact: true })).toBeVisible()
  await results.getByRole('link', { name: 'Ver detalhes de História recém-publicada' }).click()
  await expect(page).toHaveURL('/livros/78')
  await expect(page.getByRole('heading', { name: 'História recém-publicada', exact: true, level: 1 })).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\?q=historia&minPrice=0&maxPrice=9\.99$/)
  await page.reload()
  await expect(results.getByRole('heading')).toHaveCount(2)
  await expect(maximum).toHaveValue('9,99')

  const search = page.getByRole('textbox', { name: 'Buscar no catálogo' })
  await search.fill('autora real')
  await search.press('Enter')
  await expect(page).toHaveURL(/\?q=autora\+real&minPrice=0&maxPrice=9\.99$/)
  await expect(results.getByRole('heading')).toHaveCount(1)

  await page.getByRole('button', { name: 'Limpar filtro' }).click()
  await expect(page).toHaveURL(/\?q=autora\+real$/)
  await expect(results.getByRole('heading', { name: 'História 2', exact: true })).toBeVisible()
})

test('filtros exatos de autor e categoria combinam, reiniciam a página e sobrevivem ao reload', async ({ page }) => {
  variedCatalog = true
  const requests: URL[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/backend/catalog/books?')) requests.push(new URL(request.url()))
  })
  await page.goto('/catalogo?page=2')
  await expect(page.locator('.search-grid .book-card')).toHaveCount(6)
  expect([...new Set(requests.map(({ searchParams }) => searchParams.get('page')))]).toEqual(['2'])
  expect(requests.every(({ searchParams }) => searchParams.get('perPage') === '24')).toBe(true)

  const author = page.getByLabel('Autor', { exact: true })
  const category = page.getByLabel('Categoria', { exact: true })
  await author.selectOption('7')
  await category.selectOption('9')
  await page.getByRole('button', { name: 'Aplicar filtro' }).click()
  await expect(page).toHaveURL(/\/catalogo\?authorId=7&categoryId=9$/)
  await expect(page.locator('.search-grid .book-card')).toHaveCount(10)
  expect(requests.at(-1)?.searchParams.get('categoryId')).toBe('9')
  expect(requests.at(-1)?.searchParams.get('page')).toBe('1')

  await page.reload()
  await expect(author.getByRole('option', { name: 'Autora real' })).toBeAttached()
  await expect(category.getByRole('option', { name: 'Fantasia' })).toBeAttached()
  await expect(author).toHaveValue('7')
  await expect(category).toHaveValue('9')
  await expect(page.locator('.search-grid .book-card')).toHaveCount(10)

  await page.getByRole('button', { name: 'Limpar filtro' }).click()
  await expect(page).toHaveURL('/catalogo')
  await expect(page.locator('.search-grid .book-card')).toHaveCount(24)
})

test('login com credenciais erradas preserva a mensagem da API', async ({ page }) => {
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill(user.email)
  await page.getByLabel('Senha', { exact: true }).fill('senha-incorreta')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.locator('form').getByRole('alert')).toHaveText('E-mail ou senha inválidos.')
})

test('perfil público usa o layout do Meu perfil e exibe só os dados públicos', async ({ page }, info) => {
  publicReader = true
  owned = true
  await signIn(page)
  await page.goto('/perfil')
  const main = page.locator('main#main')
  const ownFavorites = main.getByRole('region', { name: 'Histórias que ficam' })
  await expect(ownFavorites.getByRole('heading', { name: book.title })).toBeVisible()
  const cover = ownFavorites.locator('.restored-profile-favorite-body .book-cover')
  const ownCoverSize = await cover.boundingBox()
  await main.getByRole('button', { name: 'Ver como visitante' }).click()
  await expect(page).toHaveURL('/leitores/9')
  await expect(main.getByRole('heading', { name: user.fullName })).toBeVisible()
  await expect(main.getByRole('link', { name: 'Voltar ao meu perfil' })).toBeVisible()
  await expect(ownFavorites.getByRole('heading', { name: book.authors[0].name })).toBeVisible()
  expect((await cover.boundingBox())!.width).toBe(ownCoverSize!.width)
  await expect(main.getByText('biblioteca', { exact: false })).toHaveCount(0)
  await expect(main.getByRole('link', { name: 'Editar perfil' })).toHaveCount(0)
  await expect(main.getByRole('link', { name: 'Editar avaliação' })).toHaveCount(0)
  await expect(main.getByRole('heading', { name: newlyPublished.title })).toBeVisible()
  await expect(main.getByRole('img', { name: '4 de 5 estrelas' })).toBeVisible()
  await expect(main.locator('.restored-profile-review-thumbnail')).toHaveAttribute(
    'src', '/api/backend/media/book-covers/profile-test.png',
  )
  await expect(main.getByText('Uma avaliação pública.')).toBeVisible()
  await expect(main.getByText('1 avaliação', { exact: true })).toBeVisible()
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.screenshot({ path: info.outputPath('perfil-publico-desktop.png'), fullPage: true })

  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  const favoriteCards = ownFavorites.locator('.restored-profile-favorite')
  const cards = await favoriteCards.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().top))
  expect(cards[1]).toBeGreaterThan(cards[0])
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  const header = await page.locator('.site-header').boundingBox()
  const avatar = await main.locator('.restored-profile-avatar').boundingBox()
  expect(avatar!.y).toBeGreaterThan(header!.y + header!.height)
  await page.screenshot({ path: info.outputPath('perfil-publico-mobile.png'), fullPage: true })

  publicReader = false
  await page.reload()
  await expect(main.getByRole('heading', { name: 'Este perfil é privado ou não está disponível.' })).toBeVisible()
  await expect(main.getByText(user.fullName)).toHaveCount(0)
  await expect(main.getByText('Uma avaliação pública.')).toHaveCount(0)
})

test('painel mostra o avatar privado da equipe e usa iniciais se a foto falhar', async ({ page }) => {
  user.role = 'editor'
  const hydrationErrors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error' && /hydrat/i.test(message.text())) hydrationErrors.push(message.text())
  })

  const avatarUrl = '/api/backend/users/9/avatar'
  expect((await page.request.get(avatarUrl)).status()).toBe(401)
  const login = await page.request.post('/api/backend/auth/login', {
    headers: { 'X-Orelha-Request': '1' },
    data: { email: user.email, password: 'valid-password' },
  })
  expect(login.ok()).toBeTruthy()
  await page.goto('/admin')

  const sidebar = page.getByRole('complementary')
  const avatar = sidebar.locator('img[src="' + avatarUrl + '"]')
  await expect(avatar).toBeVisible()
  await expect.poll(() => avatar.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark')

  await page.route('**' + avatarUrl, (route) => route.fulfill({ status: 404 }))
  await page.reload()
  await expect(sidebar.getByText('LA', { exact: true })).toBeVisible()
  expect(hydrationErrors).toEqual([])
})

test('análise de e-book preenche páginas no rascunho e preserva título editado', async ({ page }) => {
  user.role = 'editor'
  const login = await page.request.post('/api/backend/auth/login', {
    headers: { 'X-Orelha-Request': '1' },
    data: { email: user.email, password: 'valid-password' },
  })
  expect(login.ok()).toBeTruthy()
  await page.goto('/admin')
  await page.getByRole('button', { name: 'Novo livro' }).click()
  const form = page.getByRole('region', { name: 'Novo livro' })
  await form.getByLabel('Título', { exact: true }).fill('Meu título')
  await form.getByLabel('Preencher dados pelo e-book').setInputFiles({
    name: 'alienista.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4'),
  })
  await expect(form.getByLabel('Número de páginas')).toHaveValue('72')
  await expect(form.getByLabel('Título', { exact: true })).toHaveValue('Meu título')
  const selected = form.getByRole('list', { name: 'Autores selecionados' })
  await expect(selected.getByRole('button', { name: 'Remover vínculo com Machado de Assis' })).toBeVisible()
  await expect(form.getByRole('status').filter({ hasText: 'Confira em Autores: Nome a conferir' })).toBeVisible()
})

test('mostra a capa escolhida antes de qualquer upload e limpa a prévia ao remover a seleção', async ({ page }) => {
  user.role = 'editor'
  const login = await page.request.post('/api/backend/auth/login', {
    headers: { 'X-Orelha-Request': '1' },
    data: { email: user.email, password: 'valid-password' },
  })
  expect(login.ok()).toBeTruthy()
  await page.goto('/admin')
  await page.getByRole('button', { name: 'Editar Livro do banco' }).click()

  const requests: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname.endsWith('/cover')) requests.push(request.url())
  })
  const input = page.getByLabel('Capa', { exact: true })
  await input.setInputFiles({
    name: 'capa.png', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6xR8AAAAASUVORK5CYII=', 'base64'),
  })
  const preview = page.getByRole('img', { name: 'Prévia da capa selecionada' })
  await expect(preview).toHaveAttribute('src', /^blob:/)
  await expect.poll(() => preview.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1)
  expect(requests).toEqual([])
  await input.setInputFiles([])
  await expect(preview).toHaveCount(0)
})

test('progresso do upload mostra envio, processamento e resultado do servidor', async ({ page }) => {
  user.role = 'editor'
  const login = await page.request.post('/api/backend/auth/login', {
    headers: { 'X-Orelha-Request': '1' },
    data: { email: user.email, password: 'valid-password' },
  })
  expect(login.ok()).toBeTruthy()
  await page.goto('/admin')
  await page.getByRole('button', { name: 'Editar Livro do banco' }).click()

  const session = await page.context().newCDPSession(page)
  await session.send('Network.emulateNetworkConditions', {
    offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: 96 * 1024,
  })
  await page.getByLabel('E-book', { exact: true }).setInputFiles({
    name: 'livro.pdf', mimeType: 'application/pdf',
    buffer: Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(512 * 1024, 32)]),
  })
  const send = page.getByRole('button', { name: 'Enviar e-book' })
  const progress = page.getByRole('progressbar', { name: 'Progresso do envio de e-book' })
  await send.click()
  await expect(send).toBeDisabled()
  await expect(progress).toBeVisible()
  await expect.poll(async () => Number(await progress.getAttribute('value'))).toBeGreaterThan(0)
  expect(Number(await progress.getAttribute('value'))).toBeLessThan(100)
  await expect(page.getByText('Arquivo enviado. Processando…')).toBeVisible()
  await expect(progress).toHaveAttribute('value', '100')
  await expect(page.getByText('E-book atualizado.')).toBeVisible()
  await expect(progress).toHaveCount(0)
  await expect(send).toBeEnabled()

  await page.getByLabel('Capa', { exact: true }).setInputFiles({
    name: 'capa.png', mimeType: 'image/png', buffer: Buffer.from('capa inválida'),
  })
  await page.getByRole('button', { name: 'Enviar capa' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'A capa é inválida.' })).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Enviar capa' })).toBeEnabled()
})

async function signIn(page: Page) {
  await page.goto('/entrar')
  await page.getByLabel('E-mail', { exact: true }).fill(user.email)
  await page.getByLabel('Senha', { exact: true }).fill('valid-password')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/biblioteca/)
}

for (const format of ['epub', 'pdf'] as const) {
  test(`destaque sem nota reaparece no texto ao reabrir ${format.toUpperCase()}`, async ({ page }) => {
    readerFormat = format
    owned = true
    await signIn(page)
    await page.goto('/ler/41')

    const text = format === 'epub'
      ? page.frameLocator('.local-render-area iframe').getByRole('heading', { name: 'O jardim de teste' })
      : page.locator('.pdf-text-layer span').getByText('Amostra local Orelha', { exact: true })
    await page.getByRole('button', { name: 'Abrir notas e marcadores' }).click()
    await page.getByRole('button', { name: 'Salvar destaque', exact: true }).click()
    await expect(page.getByText('Selecione um trecho do texto antes de salvar um destaque.')).toBeVisible()
    expect(storedAnnotations).toHaveLength(0)
    await page.getByRole('button', { name: 'Fechar painel' }).click()

    const selected = await text.evaluate((node) => {
      const doc = node.ownerDocument
      const selection = doc.getSelection()!
      const range = doc.createRange()
      range.setStart(node.firstChild!, 0)
      range.setEnd(node.firstChild!, 7)
      selection.removeAllRanges()
      selection.addRange(range)
      return range.toString().trim()
    })

    await page.getByRole('button', { name: 'Abrir notas e marcadores' }).click()
    await page.getByRole('button', { name: 'Salvar destaque', exact: true }).click()
    await expect.poll(() => storedAnnotations[0]?.highlightedText).toBe(selected)
    const saved = storedAnnotations[0]
    expect(saved).toMatchObject({ type: 'highlight', note: null })
    await page.getByRole('button', { name: 'Salvar destaque', exact: true }).click()
    await expect(page.getByText('Este trecho já está destacado.')).toBeVisible()
    expect(storedAnnotations).toHaveLength(1)
    const legacy = { ...saved, id: 82, note: 'Nota antiga' }
    if (format === 'pdf') {
      expect(saved.startPosition).toBe('page:1:text:0')
      expect(saved.endPosition).toBe('page:1:text:7')
      legacy.startPosition = legacy.endPosition = 'page:1'
    } else {
      const [base, begin, end] = saved.startPosition.slice(8, -1).split(',')
      legacy.startPosition = `epubcfi(${base}${begin})`
      legacy.endPosition = `epubcfi(${base}${end})`
    }

    const marks = page.locator(format === 'epub' ? '.orelha-epub-highlight rect' : '.pdf-highlight-layer span')
    await expect(marks.first()).toBeVisible()
    failReaderFileOnce = format === 'pdf'
    await page.reload()
    if (format === 'pdf') {
      await page.getByRole('button', { name: 'Abrir notas e marcadores' }).click()
      await expect(page.getByRole('button', { name: 'Adicionar nota' })).toBeVisible()
      await page.getByRole('button', { name: 'Tentar abrir novamente' }).click()
    }
    await expect(marks.first()).toBeVisible()
    if (format === 'epub')
      await page.getByRole('button', { name: 'Abrir notas e marcadores' }).click()
    await expect(page.getByRole('button', { name: 'Adicionar nota' })).toBeVisible()
    await page.getByRole('button', { name: 'Remover destaque' }).click()
    await expect(marks).toHaveCount(0)

    storedAnnotations.push(legacy)
    await page.reload()
    await expect(marks.first()).toBeVisible()
  })
}

test('licença de compra identifica conta e livro e abre o pedido para reembolso', async ({ page }) => {
  user.role = 'admin'
  adminCommerce = true
  const login = await page.request.post('/api/backend/auth/login', {
    headers: { 'X-Orelha-Request': '1' },
    data: { email: user.email, password: 'valid-password' },
  })
  expect(login.ok()).toBeTruthy()
  await page.goto('/admin')
  await page.getByRole('button', { name: 'Licenças', exact: true }).click()
  const row = page.getByRole('row').filter({ hasText: 'Cliente do pedido' })
  await expect(row.getByText('Livro do banco')).toBeVisible()
  await row.getByText('#52', { exact: true }).click()
  await expect(row.getByText('Conta ativa')).toBeVisible()
  await row.getByRole('button', { name: 'Ver pedido' }).click()
  const detail = page.getByRole('dialog', { name: 'ORD-TESTE-91' })
  await expect(detail.getByText('Cliente do pedido')).toBeVisible()
  await expect(detail.getByText('Livro do banco')).toBeVisible()
  await detail.getByRole('button', { name: 'Reembolsar pedido' }).click()
  await detail.getByLabel('Motivo do reembolso').fill('Teste de reembolso')
  await detail.getByRole('button', { name: 'Confirmar reembolso' }).click()
  await expect(detail.getByText('Pedido reembolsado.')).toBeVisible()
  await detail.getByRole('button', { name: 'Fechar' }).click()
  await expect(page.getByRole('heading', { name: 'Pedidos', exact: true })).toBeFocused()
})

test('admin bloqueia livro excluído, restaura o cadastro e libera o acesso', async ({ page }) => {
  user.role = 'admin'
  archivedBook = true
  const login = await page.request.post('/api/backend/auth/login', {
    headers: { 'X-Orelha-Request': '1' },
    data: { email: user.email, password: 'valid-password' },
  })
  expect(login.ok()).toBeTruthy()
  await page.goto('/admin')
  await page.getByRole('button', { name: 'Livros', exact: true }).click()
  const filter = page.getByLabel('Filtrar livros por status')
  await filter.selectOption('deleted')
  const record = page.getByRole('row').filter({ hasText: book.title })
  await expect(record.getByText('Excluído', { exact: true })).toBeVisible()
  await record.getByRole('button', { name: 'Bloquear acesso' }).click()
  const actions = page.getByRole('dialog')
  await actions.getByLabel('Motivo do bloqueio').fill('Direitos da edição em revisão')
  await actions.getByRole('button', { name: 'Confirmar' }).click()
  await expect(record.getByText('Acesso suspenso')).toBeVisible()

  await record.getByRole('button', { name: 'Restaurar', exact: true }).click()
  await expect(actions.getByRole('heading', { name: 'Restaurar como indisponível' })).toBeVisible()
  await actions.getByRole('button', { name: 'Confirmar' }).click()
  await expect(page.getByText('Nenhum livro excluído encontrado.')).toBeVisible()
  await filter.selectOption('unavailable')
  await expect(record.getByText('Acesso suspenso')).toBeVisible()
  await record.getByRole('button', { name: 'Liberar acesso' }).click()
  await expect(actions.getByText('Direitos da edição em revisão', { exact: false })).toBeVisible()
  await actions.getByRole('button', { name: 'Confirmar' }).click()
  await expect(record.getByText('Acesso suspenso')).toHaveCount(0)
  await expect(record.getByText('Indisponível', { exact: true })).toBeVisible()
})

test('biblioteca no celular preserva progresso e reflete a liberação ao navegar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  owned = true
  accessBlockReason = 'Motivo interno'
  savedProgress = { position: '12', percentage: 40, updatedAt: new Date().toISOString() }
  await signIn(page)
  await expect(page.getByText('Acesso suspenso', { exact: true })).toBeVisible()
  const detail = page.getByRole('link', { name: `Ver meu livro: ${book.title}` })
  const refreshed = page.waitForResponse((response) => response.url().includes('/api/backend/library?page='))
  await detail.click()
  await refreshed
  await expect(page.getByRole('progressbar', { name: 'Seu progresso no livro' })).toHaveAttribute('aria-valuenow', '40')
  await expect(page.getByRole('button', { name: /Baixar EPUB/ })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Continuar leitura' })).toHaveCount(0)
  await expect(page.getByText('Motivo interno')).toHaveCount(0)

  accessBlockReason = null
  await page.getByRole('link', { name: 'Meus livros', exact: true }).first().click()
  await detail.click()
  await expect(page.getByRole('link', { name: 'Continuar leitura' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Baixar EPUB' })).toBeVisible()
})

test('configurações posicionam o cabeçalho do e-mail e preservam a posição da pergunta', async ({ page }) => {
  await signIn(page)
  await page.goto('/configuracoes')
  await page.getByRole('button', { name: 'Conta', exact: true }).click()
  const email = page.getByRole('heading', { name: 'E-mail do perfil', exact: true })
  const form = email.locator('..')
  expect((await email.boundingBox())!.y).toBeLessThan((await form.getByLabel('Senha atual').boundingBox())!.y)

  await page.getByRole('button', { name: 'Suporte', exact: true }).click()
  const question = page.locator('summary').filter({ hasText: 'Como funciona o pagamento desta versão?' })
  await question.scrollIntoViewIfNeeded()
  const before = await question.boundingBox()
  await question.click()
  await expect(question.locator('..')).toHaveAttribute('open', '')
  const after = await question.boundingBox()
  expect(after!.x).toBe(before!.x)
  expect(Math.abs(after!.y - before!.y)).toBeLessThanOrEqual(1)
})

test('compra usa preço e parcelas da API e libera licença retornada', async ({ page }) => {
  await signIn(page)
  await page.goto('/livros/41')
  await page.getByRole('button', { name: 'Adicionar ao carrinho', exact: true }).click()
  await page.getByRole('link', { name: /Carrinho, 1 livros/ }).click()
  await page.getByRole('link', { name: 'Finalizar compra', exact: true }).click()
  await page.getByRole('radio', { name: /Cartão/ }).check()
  await page.getByLabel('Parcelamento sem juros').selectOption('3')
  await page.getByRole('button', { name: 'Confirmar compra simulada' }).click()
  await expect(page).toHaveURL(/pedidos\?aprovado=1/)
  await expect(page.locator('.order-receipt')).toContainText('R$ 19,90')
  expect(order?.paymentInstallments).toBe(3)
  expect(order?.payments).toEqual([664, 663, 663])
  await page.goto('/biblioteca')
  await expect(page.getByRole('link', { name: 'Ver meu livro: Livro do banco' })).toBeVisible()
})
test('livro privado não entra no catálogo e 401 limpa identidade e biblioteca', async ({
  page,
}) => {
  privateLibrary = true
  await signIn(page)
  await expect(page.getByRole('link', { name: 'Ver meu livro: Edição privada' })).toBeVisible()
  await page.getByRole('link', { name: 'Orelha — catálogo', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Edição privada' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Abrir menu da conta' }).click()
  await page.getByRole('menuitem', { name: 'Desconectar' }).click()
  await expect(page.getByRole('link', { name: 'Entrar', exact: true })).toBeVisible()
  await page.goto('/livros/42')
  await expect(page.getByRole('heading', { name: 'Edição privada' })).toHaveCount(0)
  await signIn(page)
  expireLibrary = true
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Entre para acessar seus livros' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver meu livro: Edição privada' })).toHaveCount(0)
})

test('leitor abre EPUB protegido pelo proxy e sincroniza CFI real ao reiniciar', async ({
  page,
}) => {
  owned = true
  await signIn(page)
  await page.goto('/ler/41?reiniciar=1')
  await expect(
    page
      .frameLocator('.local-render-area iframe')
      .getByRole('heading', { name: 'O jardim de teste' }),
  ).toBeVisible()
  await expect.poll(() => progressWrites).toBeGreaterThan(0)
  expect(savedProgress?.position).toMatch(/^epubcfi\(/)
  expect(savedProgress?.percentage).toBe(0)
  await page.getByRole('button', { name: 'Alterar aparência' }).click()
  await page.getByRole('button', { name: /Orelha$/ }).click()
  await expect(page.frameLocator('.local-render-area iframe').locator('body')).toHaveCSS(
    'background-color',
    'rgb(27, 27, 40)',
  )
})

async function openPagedReader(
  page: Page,
  { publisherSpacing = false, publisherLayout = false } = {},
) {
  const archive = await JSZip.loadAsync(
    await readFile(filePath.join(__dirname, 'fixtures/amostra.epub')),
  )
  const chapter = await archive.file('OEBPS/chapter.xhtml')!.async('string')
  const paragraphs = Array.from(
    { length: 100 },
    (_, index) => `<p>Parágrafo ${index + 1}. ${'Clara leu uma página do seu caderno na varanda. '.repeat(8)}</p>`,
  ).join('')
  const styled = publisherSpacing ? chapter.replace('</head>', '<style>p{line-height:1.1}</style></head>') : chapter
  archive.file('OEBPS/chapter.xhtml', styled.replace('</body>', paragraphs + '</body>'))
  if (publisherLayout) {
    const metadata = await archive.file('OEBPS/content.opf')!.async('string')
    archive.file('OEBPS/content.opf', metadata.replace(
      '</metadata>',
      '<meta property="rendition:flow">scrolled-doc</meta><meta property="rendition:spread">none</meta></metadata>',
    ))
  }
  readerEpub = await archive.generateAsync({ type: 'nodebuffer' })
  owned = true
  await signIn(page)
  await page.goto('/ler/41')
  await expect(page.getByRole('slider', { name: 'Posição no livro' })).toBeEnabled()
}

test('barra do EPUB acompanha o arraste e as setas viram páginas após soltar', async ({ page }) => {
  await openPagedReader(page)
  const progress = page.getByRole('slider', { name: 'Posição no livro' })
  const box = (await progress.boundingBox())!
  const centerY = box.y + box.height / 2
  await page.mouse.move(box.x + 8, centerY)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.35, centerY, { steps: 20 })
  await expect(progress).toHaveValue(/^3[3-6](?:\.\d+)?$/)
  await expect(page.locator('.reader-position > span')).toHaveText(/^Seção: página 1 de /)
  expect(progressWrites).toBe(0)
  await page.mouse.up()
  await expect.poll(() => savedProgress?.percentage ?? 0).toBeGreaterThan(20)
  const target = savedProgress!.position
  const percentage = savedProgress!.percentage
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => savedProgress?.percentage ?? 0).toBeGreaterThan(percentage)
  await page.keyboard.press('ArrowLeft')
  await expect.poll(() => savedProgress?.position).toBe(target)

  await progress.press('ArrowRight')
  await expect(progress).toBeFocused()
  await page.getByRole('button', { name: 'Alterar aparência' }).click()
  await page.getByLabel('Indicador de leitura').selectOption('pages')
  await page.getByRole('button', { name: 'Fechar painel' }).click()
  await expect(page.locator('.reader-percentage')).toHaveText(new RegExp('^[1-9][0-9]*/' + book.pageCount + '$'))
  await expect(page.locator('.reader-position > span')).toHaveText(/^Seção: página \d+ de \d+$/)
})

test('aviso de progresso do EPUB não redimensiona a área de leitura', async ({ page }) => {
  await openPagedReader(page)
  const area = page.locator('.local-render-area')
  const height = await area.evaluate((element) => element.clientHeight)
  const next = page.getByRole('button', { name: 'Próxima página', exact: true })
  const status = page.locator('.reader-sync-status')
  let returnDifferentPosition = false
  await page.route('**/api/backend/library/41/progress', async (route) => {
    const response = await route.fetch()
    const { data } = await response.json()
    await route.fulfill({ response, json: { data: returnDifferentPosition
      ? { ...data, position: 'epubcfi(/6/2!/4/2/1:0)', updatedAt: new Date(Date.now() + 5000).toISOString() }
      : { ...data, percentage: data.percentage + 1 },
    } })
  })

  await next.click()
  await expect(status).toHaveAttribute('data-state', 'saved')
  returnDifferentPosition = true
  await next.click()
  await expect(status.getByRole('button', { name: 'Restaurar posição salva' })).toBeVisible()
  expect(await area.evaluate((element) => element.clientHeight)).toBe(height)
})

test('EPUB repagina sem cortar colunas ao mudar tamanho e espaçamento', async ({ page }) => {
  await openPagedReader(page, { publisherSpacing: true })
  const next = page.getByRole('button', { name: 'Próxima página', exact: true })
  await next.click()
  await expect.poll(() => progressWrites).toBeGreaterThan(0)
  const anchor = savedProgress!.position
  const writes = progressWrites

  const layout = () => page.locator('.local-render-area').evaluate((area) => {
    const stage = area.querySelector('.epub-container')
    const frame = stage?.querySelector('iframe')
    const doc = frame?.contentDocument
    const paragraphElement = doc?.querySelector('p')
    if (!stage || !frame?.contentWindow || !doc?.body || !paragraphElement)
      return { font: '', spacing: 0, columnMismatch: Infinity, offset: Infinity, advanced: false }
    const body = frame.contentWindow.getComputedStyle(doc.body)
    const paragraph = frame.contentWindow.getComputedStyle(paragraphElement)
    const spread = 2 * (parseFloat(body.columnWidth) + parseFloat(body.columnGap))
    const left = Math.abs(stage.scrollLeft)
    return {
      font: body.fontSize,
      spacing: Number((parseFloat(paragraph.lineHeight) / parseFloat(paragraph.fontSize)).toFixed(2)),
      columnMismatch: Math.abs(area.clientWidth - spread),
      offset: Math.min(left % spread, spread - left % spread),
      advanced: left > 0,
    }
  })
  await page.getByRole('button', { name: 'Alterar aparência' }).click()
  const fontSize = page.getByRole('slider', { name: 'Tamanho do texto', exact: true })
  await fontSize.press('End')
  await expect.poll(async () => (await layout()).font).toBe('26px')
  await expect.poll(async () => (await layout()).columnMismatch, { timeout: 4500 }).toBeLessThan(2)
  await expect.poll(async () => (await layout()).offset).toBeLessThan(2)

  const spacing = page.getByLabel(/Espaçamento/)
  await spacing.selectOption('2')
  await expect.poll(async () => (await layout()).spacing).toBe(2)
  await spacing.selectOption('1.5')
  await fontSize.press('Home')
  await expect.poll(layout).toMatchObject({ font: '12px', spacing: 1.5 })
  await page.keyboard.press('Escape')
  await expect.poll(async () => (await layout()).columnMismatch).toBeLessThan(2)
  await expect.poll(async () => (await layout()).offset).toBeLessThan(2)
  expect(savedProgress!.position).toBe(anchor)
  expect(progressWrites).toBe(writes)
  await next.click()
  await expect.poll(() => progressWrites).toBeGreaterThan(writes)
  await page.getByRole('button', { name: 'Alterar aparência' }).click()
  await fontSize.press('ArrowRight')
  await expect.poll(layout).toMatchObject({ font: '13px', spacing: 1.5 })
  await page.reload()
  await expect.poll(layout).toMatchObject({ font: '13px', spacing: 1.5 })
})

for (const [device, viewport] of [
  ['desktop', { width: 1440, height: 1000 }],
  ['celular', { width: 390, height: 844 }],
] as const) {
  test(`painéis e modo foco mantêm a diagramação no ${device}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await openPagedReader(page, { publisherLayout: device === 'celular' })
    const next = page.getByRole('button', { name: 'Próxima página', exact: true })
    await next.click()
    await expect.poll(() => progressWrites).toBeGreaterThan(0)
    const saved = { position: savedProgress!.position, writes: progressWrites }

    const layout = () => page.locator('.local-render-area').evaluate((area) => {
      const rect = area.getBoundingClientRect()
      const stage = area.querySelector('.epub-container')
      const frame = stage?.querySelector('iframe')
      const body = frame?.contentDocument?.body
      const style = body && frame?.contentWindow?.getComputedStyle(body)
      return {
        x: rect.x, y: rect.y, width: rect.width, height: rect.height,
        left: stage?.scrollLeft,
        column: style?.columnWidth, gap: style?.columnGap,
      }
    })
    const initial = await layout()
    const label = page.locator('.reader-position > span')
    const initialLabel = await label.textContent()
    expect(initial.width).toBeGreaterThan(0)
    expect(initial.height).toBeGreaterThan(0)
    const more = page.getByRole('button', { name: 'Mais ferramentas', exact: true })
    const mobile = device === 'celular'
    if (mobile) {
      expect(Math.abs(initial.width - parseFloat(initial.column ?? ''))).toBeLessThan(2)
      expect((await page.locator('.reader-toolbar').boundingBox())!.height).toBeLessThan(50)
      expect((await page.locator('.reader-footer').boundingBox())!.height).toBeLessThan(50)
      expect((await more.boundingBox())!.width).toBeGreaterThanOrEqual(44)
    }

    for (const name of ['Alterar aparência', 'Abrir notas e marcadores', 'Abrir sumário', 'Buscar no livro']) {
      const action = page.getByRole('button', { name, exact: true })
      const inMore = mobile && name !== 'Alterar aparência'
      if (inMore) {
        await more.click()
        await expect.poll(layout).toEqual(initial)
      }
      await action.click()
      if (name === 'Alterar aparência') await expect(page.getByText('Páginas na tela')).toHaveCount(0)
      const close = page.getByRole('button', { name: 'Fechar painel', exact: true })
      await expect(close).toBeFocused()
      await expect.poll(layout, { timeout: 3000 }).toEqual(initial)
      await expect(label).toHaveText(initialLabel!)
      await close.press('Escape')
      await expect(inMore ? more : action).toBeFocused()
      await expect.poll(layout).toEqual(initial)
    }
    const focus = page.getByRole('button', { name: 'Entrar no modo foco' })
    await focus.click()
    await expect(page.getByRole('button', { name: 'Alterar aparência' })).toBeHidden()
    await expect.poll(layout, { timeout: 3000 }).toEqual(initial)
    await expect(label).toHaveText(initialLabel!)
    await page.getByRole('button', { name: 'Sair do modo foco' }).click()
    await expect.poll(layout).toEqual(initial)
    expect(savedProgress!.position).toBe(saved.position)
    expect(progressWrites).toBe(saved.writes)

    // A janela realmente redimensionada recompõe a leitura e mantém a âncora.
    await page.setViewportSize(device === 'desktop'
      ? { width: 768, height: 950 }
      : { width: 844, height: 390 })
    if (mobile) await page.evaluate(() => window.dispatchEvent(new Event('orientationchange')))
    await expect.poll(async () => (await layout()).width).not.toBe(initial.width)
    const spreadDifference = async () => {
      const { width, column, gap } = await layout()
      const columnWidth = parseFloat(column ?? '')
      const spread = mobile ? 2 * (columnWidth + parseFloat(gap ?? '')) : columnWidth
      return Math.abs(width - spread)
    }
    await expect.poll(spreadDifference).toBeLessThan(2)
    expect(savedProgress!.position).toBe(saved.position)
    expect(progressWrites).toBe(saved.writes)
    if (mobile) {
      await page.reload()
      await expect.poll(spreadDifference).toBeLessThan(2)
    }
    await next.click()
    await expect.poll(() => progressWrites).toBeGreaterThan(saved.writes)
  })
}

test('tela cheia mantém a paginação e o trecho atual ao entrar e sair', async ({ page }) => {
  await page.setViewportSize({ width: 1080, height: 780 })
  await openPagedReader(page)
  const next = page.getByRole('button', { name: 'Próxima página', exact: true })
  const area = page.locator('.local-render-area')
  const label = page.locator('.reader-position > span')
  const size = () => area.evaluate(({ clientWidth, clientHeight }) => [clientWidth, clientHeight])

  await next.click()
  await expect.poll(() => savedProgress?.position).toMatch(/^epubcfi\(/)
  const pageSize = await size()
  const before = await label.textContent()
  const writes = progressWrites

  await page.getByRole('button', { name: 'Entrar em tela cheia' }).click()
  await expect(page.getByRole('button', { name: 'Sair da tela cheia' })).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await expect.poll(size).toEqual(pageSize)
  await expect(label).toHaveText(before!)
  expect(progressWrites).toBe(writes)

  await next.click()
  await expect.poll(() => progressWrites).toBeGreaterThan(writes)
  const inFullscreen = await label.textContent()
  const anchor = savedProgress!.position
  await page.setViewportSize({ width: 1080, height: 780 })
  await page.evaluate(() => document.exitFullscreen())
  await expect(page.getByRole('button', { name: 'Entrar em tela cheia' })).toBeVisible()
  await expect.poll(size).toEqual(pageSize)
  await expect(label).toHaveText(inFullscreen!)
  expect(savedProgress?.position).toBe(anchor)
})

test('foto da conta aparece na avaliação própria sem duplicar a entrada pública', async ({
  page,
}) => {
  owned = true
  ownReview = true
  await signIn(page)
  await page.goto('/livros/41')
  const own = page
    .locator('.review-entry')
    .filter({ has: page.getByText('Sua avaliação', { exact: true }) })
  await expect(own.locator('.review-author img')).toBeVisible()
  await expect
    .poll(() => own.locator('img').evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
  await expect(page.getByText('Minha avaliação', { exact: true })).toHaveCount(1)
  await mkdir('.impeccable/avatar-abertura', { recursive: true })
  await own.screenshot({ path: '.impeccable/avatar-abertura/avaliacao.png' })
  await page.route('**/api/backend/users/9/avatar', (route) => route.abort())
  await page.reload()
  await expect(own.locator('.suggestion-person')).toHaveText('LA')
  await page.goto('/perfil')
  await expect(page.getByText('Minha avaliação', { exact: true })).toBeVisible()
})
test('abertura varia o catálogo por visita e mantém escolha ao navegar', async ({ page }) => {
  variedCatalog = true
  await page.goto('/')
  await expect(page.locator('.home-book:not([data-wrap])')).toHaveCount(5)
  const selected = await page
    .locator('.home-book:not([data-wrap])')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')))
  expect(new Set(selected).size).toBe(5)
  await mkdir('.impeccable/avatar-abertura', { recursive: true })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.allSettled(
      document
        .getAnimations()
        .filter((a) => a instanceof CSSAnimation && a.animationName === 'home-fan-unfold')
        .map((a) => a.finished),
    )
  })
  await page.screenshot({ path: '.impeccable/avatar-abertura/desktop-home.png' })
  await page.locator('.home-book-2').hover()
  await page.evaluate(async () => {
    await Promise.allSettled(
      document
        .getAnimations()
        .filter(
          (a) =>
            a.effect instanceof KeyframeEffect &&
            (a.effect.target as Element)?.classList?.contains('home-book'),
        )
        .map((a) => a.finished),
    )
  })
  await page.screenshot({ path: '.impeccable/avatar-abertura/desktop-hover.png' })
  await page.mouse.move(0, 0)
  const seed = await page.evaluate(() => sessionStorage.getItem('orelha.home.selection.v1'))
  expect(seed).toBeTruthy()
  await page.goto('/?q=história')
  await page.getByRole('link', { name: 'Orelha — catálogo', exact: true }).click()
  await expect(page.locator('.home-book:not([data-wrap])')).toHaveCount(5)
  expect(
    await page
      .locator('.home-book:not([data-wrap])')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
  ).toEqual(selected)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.home-book-motion').first()).toHaveCSS('animation-name', 'none')
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: '.impeccable/avatar-abertura/mobile-home.png' })
})

test('prévia do leque espelha a capa no PC e preserva o toque no celular', async ({ page }, info) => {
  variedCatalog = true
  await page.setViewportSize({ width: 1273, height: 620 })
  await page.goto('/')
  const spread = page.locator('.home-book-spread')
  const cover = spread.locator('.home-book-1')
  await expect(cover).toBeVisible()
  const initialX = (await cover.boundingBox())!.x
  const href = await cover.getAttribute('href')
  await cover.hover()
  await expect(spread).toHaveAttribute('data-preview', 'true')
  await expect(spread).toHaveAttribute('data-preview-side', 'left')
  const artwork = cover.locator('.home-book-travel')
  await expect.poll(async () => (await artwork.boundingBox())!.x).toBeLessThan(initialX - 60)
  expect((await cover.boundingBox())!.x).toBeCloseTo(initialX, 0)
  const copy = spread.locator('.home-quick-preview')
  expect((await copy.boundingBox())!.x).toBeGreaterThan((await artwork.boundingBox())!.x)
  const details = page.getByRole('link', { name: 'Ver detalhes', exact: true })
  await expect(details).toHaveAttribute('href', href!)
  await expect(page.locator('.home-preview-synopsis')).toHaveText('Sinopse do catálogo real')
  expect((await page.getByRole('heading', { name: 'Explore o catálogo' }).boundingBox())!.y)
    .toBeGreaterThanOrEqual(620)
  await details.hover()
  await expect(spread).toHaveAttribute('data-preview', 'true')
  await page.screenshot({ path: info.outputPath('previa-esquerda.png'), animations: 'disabled' })
  await page.keyboard.press('Escape')
  await expect(spread).toHaveAttribute('data-returning', 'true')
  const adjacent = spread.locator('.home-book-2')
  await expect(adjacent).toHaveCSS('transition-delay', '0.22s, 0.38s, 0s')
  await expect(details).toBeHidden()
  await expect(adjacent).toHaveCSS('opacity', '1')

  await page.mouse.move(0, 0)
  const right = spread.locator('.home-book-3')
  const rightHref = await right.getAttribute('href')
  await right.hover()
  await expect(spread).toHaveAttribute('data-preview-side', 'right')
  await expect(details).toHaveAttribute('href', rightHref!)
  const rightArtwork = right.locator('.home-book-travel')
  await expect.poll(async () => (await rightArtwork.boundingBox())!.x - (await copy.boundingBox())!.x)
    .toBeGreaterThan(300)
  await page.screenshot({ path: info.outputPath('previa-direita.png'), animations: 'disabled' })
  await right.click()
  await expect(page).toHaveURL(new RegExp(rightHref + '$'))

  await page.setViewportSize({ width: 390, height: 760 })
  await page.goto('/')
  const center = spread.locator('.home-book-2')
  await center.hover()
  await expect(spread).not.toHaveAttribute('data-preview')
  const mobileHref = await center.getAttribute('href')
  await center.click()
  await expect(page).toHaveURL(new RegExp(mobileHref + '$'))
})

test('abertura sorteia de novo no reload e mantém a escolha na navegação interna', async ({ page }) => {
  variedCatalog = true
  await page.addInitScript(() => {
    const key = 'orelha.home.selection.v1'
    if (!sessionStorage.getItem(key)) sessionStorage.setItem(key, '42')
    let nextSeed = 99
    const random = crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues = <T extends ArrayBufferView>(values: T): T => {
      if (values instanceof Uint32Array && values.length === 1) {
        values[0] = nextSeed++
        return values
      }
      return random(values)
    }
  })

  const covers = page.locator('.home-book:not([data-wrap])')
  const titles = () => covers.evaluateAll((links) => links.map((link) => link.getAttribute('href')))
  await page.goto('/')
  await expect(covers).toHaveCount(5)
  const original = await titles()

  await page.reload()
  await expect(covers).toHaveCount(5)
  const refreshed = await titles()
  expect(refreshed).not.toEqual(original)

  await page.locator('.home-book-2').click()
  await expect(page).toHaveURL(/\/livros\/\d+$/)
  await page.getByRole('link', { name: 'Orelha — catálogo', exact: true }).click()
  await expect.poll(titles).toEqual(refreshed)
})

test('login pelo formulário funciona quando o túnel reescreve o host', async ({ page }) => {
  await page.route('**/api/backend/auth/login', async (route) => {
    await route.continue({
      headers: {
        ...(await route.request().allHeaders()),
        'x-forwarded-host': 'next-interno:3000',
      },
    })
  })
  await page.goto('/entrar')
  await page.getByLabel('E-mail', { exact: true }).fill(user.email)
  await page.getByLabel('Senha', { exact: true }).fill('valid-password')
  const response = page.waitForResponse((res) => res.url().endsWith('/api/backend/auth/login'))
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  const login = await response
  expect(login.status(), await login.text()).toBe(200)
  await expect(page).toHaveURL(/biblioteca/)
  await page.reload()
  await expect(page.getByRole('heading', { name: /Meus livros/ })).toBeVisible()
})

test('catálogo abre enquanto a biblioteca privada ainda carrega', async ({ page }) => {
  owned = true
  savedProgress = { position: 'page:3', percentage: 30, updatedAt: '2026-11-18T10:00:00Z' }
  await signIn(page)
  let release = () => {}
  const blocked = new Promise<void>((resolve) => {
    release = resolve
  })
  const perBook: string[] = []
  page.on('request', (request) => {
    if (/\/api\/backend\/library\/\d+\/(progress|review)$/.test(request.url()))
      perBook.push(request.url())
  })
  await page.route('**/api/backend/library?*', async (route) => {
    await blocked
    await route.continue()
  })
  try {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Explore o catálogo' })).toBeVisible()
  } finally {
    release()
  }
  await page.getByRole('button', { name: 'Abrir menu da conta' }).click()
  await page.getByRole('menuitem', { name: 'Meus livros' }).click()
  await expect(page.getByRole('link', { name: 'Ver meu livro: Livro do banco' })).toBeVisible()
  await expect(
    page.getByRole('progressbar', { name: /Progresso de Livro do banco/ }),
  ).toHaveAttribute('aria-valuenow', '30')
  expect(perBook).toEqual([])
})

test('login mostra as três capas completas em telas baixas e no celular', async ({ page }) => {
  // The editorial covers render immediately, independently of catalog requests.
  await page.route('**/api/backend/catalog/**', (route) => route.abort())
  await page.goto('/entrar')
  await expect(page.locator('.auth-books .book-cover')).toHaveCount(3)
  for (const [width, height] of [
    [1440, 900],
    [1024, 620],
    [850, 500],
    [390, 740],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height })
    const coversFit = await page.locator('.auth-books .book-cover').evaluateAll((covers) =>
      covers.every((cover) => {
        const rect = cover.getBoundingClientRect()
        const panel = cover.closest('.auth-intro')!.getBoundingClientRect()
        return (
          rect.width > 0 &&
          rect.left >= panel.left &&
          rect.right <= panel.right &&
          rect.top >= 0 &&
          rect.bottom <= innerHeight
        )
      }),
    )
    expect(coversFit, `Capas inteiras a ${width} × ${height}`).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('prateleiras variam por visita, evitam repetição e deixam todo o catálogo acessível', async ({ page }) => {
  variedCatalog = true
  await page.addInitScript(() => {
    sessionStorage.setItem('orelha.home.selection.v1', '42')
    const random = crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues = <T extends ArrayBufferView>(values: T): T => {
      if (values instanceof Uint32Array && values.length === 1) {
        values[0] = 99
        return values
      }
      return random(values)
    }
  })

  await page.goto('/')
  const recentlyAdded = page.getByRole('region', { name: 'Adicionados recentemente' })
  const discovery = page.getByRole('region', { name: 'Para descobrir' })
  const genre = page.locator('.shelf').filter({ has: page.getByRole('heading', { name: /^Explore / }) })
  const ids = (section: ReturnType<Page['locator']>) =>
    section.locator('.book-card').evaluateAll((cards) =>
      cards.map((card) => Number((card as HTMLElement).dataset.bookId)),
    )
  await expect(recentlyAdded.locator('.book-card')).toHaveCount(8)
  expect(await ids(recentlyAdded)).toEqual([70, 69, 68, 67, 66, 65, 64, 63])
  const discoveryBefore = await ids(discovery)
  const genreName = (await genre.getAttribute('aria-label'))!.replace(/^Explore /, '')
  const genreBooks = await ids(genre)
  expect(genreBooks.length).toBeGreaterThanOrEqual(4)
  expect(genreBooks.every((id) => catalogCategories[(id - 41) % catalogCategories.length].name === genreName)).toBe(true)
  const selected = [...(await ids(recentlyAdded)), ...discoveryBefore, ...genreBooks]
  expect(new Set(selected).size).toBe(selected.length)
  expect(selected.length).toBeLessThan(30)

  await page.getByRole('link', { name: 'Ver catálogo completo' }).click()
  await expect(page).toHaveURL(/\/catalogo$/)
  await expect(page.getByRole('heading', { name: 'Catálogo completo' })).toBeInViewport()
  await expect(page.locator('.search-grid .book-card')).toHaveCount(24)
  await page.getByRole('link', { name: 'Próxima' }).click()
  await expect(page).toHaveURL(/\/catalogo\?page=2$/)
  await expect(page.locator('.search-grid .book-card')).toHaveCount(6)
  await page.getByRole('link', { name: 'Voltar ao catálogo', exact: true }).click()
  await expect.poll(() => ids(discovery)).toEqual(discoveryBefore)
  await expect.poll(() => ids(genre)).toEqual(genreBooks)

  await page.reload()
  await expect(discovery.locator('.book-card')).toHaveCount(discoveryBefore.length)
  await expect.poll(async () => (await ids(discovery)).sort()).not.toEqual([...discoveryBefore].sort())
  expect(await ids(recentlyAdded)).toEqual([70, 69, 68, 67, 66, 65, 64, 63])
})

test('catálogo pequeno mostra as prateleiras que consegue preencher', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Adicionados recentemente' })).toBeVisible()
  await expect(page.locator('.shelf').filter({ has: page.getByRole('heading', { name: /^Explore / }) })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Para descobrir' })).toHaveCount(0)
  await page.goto('/catalogo')
  await expect(page.locator('.search-grid .book-card')).toHaveCount(1)
})

test('abertura mantém capas grandes e termina antes do catálogo', async ({ page }, info) => {
  variedCatalog = true
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height, coverWidth] of [[1273, 620, 165], [900, 520, 140], [390, 650, 125], [320, 568, 115]]) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    const cover = page.locator('.home-book-2 .book-cover')
    await expect(cover).toBeVisible()
    const link = page.getByRole('link', { name: 'Encontre sua próxima leitura' })
    const heading = page.getByRole('heading', { name: 'Explore o catálogo' })
    expect((await cover.boundingBox())!.width).toBeGreaterThanOrEqual(coverWidth)
    expect((await link.boundingBox())!.y + (await link.boundingBox())!.height).toBeLessThanOrEqual(height)
    expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(height)
    expect(await page.evaluate(() => scrollY === 0 && document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (width === 1273 || width === 390)
      await page.screenshot({ path: info.outputPath(`abertura-${width}.png`) })
  }
})

test('degradê das capas diminui em etapas nos dois extremos e o título alinha com a primeira capa', async ({ page }, info) => {
  variedCatalog = true
  await page.setViewportSize({ width: 1273, height: 620 })
  await page.goto('/')
  const shelf = page.getByRole('region', { name: 'Para descobrir' })
  const track = shelf.locator('.shelf-track')
  const title = shelf.locator('.shelf-title')
  const first = shelf.locator('.book-cover').first()
  await expect(first).toBeVisible()
  expect((await title.boundingBox())!.x).toBeCloseTo((await first.boundingBox())!.x, 0)
  await expect(title).toHaveCSS('mask-image', 'none')
  await shelf.evaluate(el => window.scrollBy({
    top: el.getBoundingClientRect().top - 153, behavior: 'instant',
  }))

  const states = await track.evaluate(async (el) => {
    const rail = el as HTMLElement
    const originalSnapType = rail.style.scrollSnapType
    rail.style.scrollSnapType = 'none'
    const limit = rail.scrollWidth - rail.clientWidth
    const values = []
    for (const left of [0, 35, 80, limit - 80, limit - 35, limit]) {
      rail.scrollTo({ left, behavior: 'instant' })
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      values.push({
        left: Number(rail.style.getPropertyValue('--shelf-left-fade')),
        right: Number(rail.style.getPropertyValue('--shelf-right-fade')),
      })
    }
    rail.style.scrollSnapType = originalSnapType
    return values
  })
  expect(states[0].left).toBe(0)
  expect(states[1].left).toBeGreaterThan(0)
  expect(states[2].left).toBeGreaterThan(states[1].left)
  expect(states[3].right).toBeGreaterThan(states[4].right)
  expect(states[4].right).toBeGreaterThan(0)
  expect(states[5].right).toBe(0)
  await expect(shelf.getByRole('button', { name: 'Avançar em Para descobrir' })).toBeDisabled()
  await expect(shelf.getByRole('button', { name: 'Voltar em Para descobrir' })).toBeEnabled()
  await page.screenshot({ path: info.outputPath('carrossel-fim.png') })
  await shelf.getByRole('button', { name: 'Voltar em Para descobrir' }).click()
  await expect(shelf.getByRole('button', { name: 'Avançar em Para descobrir' })).toBeEnabled()
  await page.screenshot({ path: info.outputPath('carrossel-em-movimento.png'), animations: 'disabled' })
})

test('leque mantém a ordem e as setas ficam fora da expansão do cartão anterior', async ({
  page,
}) => {
  variedCatalog = true
  await page.goto('/')
  const cover = page.locator('.home-book-1')
  await expect(cover).toBeVisible()
  const stack = () =>
    cover.evaluate((element) => {
      const style = getComputedStyle(element)
      return { zIndex: style.zIndex, transform: style.transform }
    })
  const movingCover = cover.locator('.book-cover')
  const resting = await stack()
  await expect(movingCover).toHaveCSS('transform', 'none')
  await cover.hover()
  await expect(cover).toHaveCSS('z-index', resting.zIndex)
  await expect(cover).toHaveCSS('transform', resting.transform)
  await expect(movingCover).not.toHaveCSS('transform', 'none')
  await page.mouse.move(0, 0)
  await expect(movingCover).toHaveCSS('transform', 'none')

  const first = page.getByRole('region', { name: 'Adicionados recentemente', exact: true })
  const second = page.getByRole('region', { name: 'Para descobrir', exact: true })
  const arrow = second.getByRole('button', { name: /Avançar/ })
  const card = first.locator('.book-card[data-partial="false"]').last()
  const gap = await first.evaluate((shelf) => {
    const lastBookBottom = Math.max(...Array.from(shelf.querySelectorAll('.book-card'), (book) => book.getBoundingClientRect().bottom))
    return shelf.nextElementSibling!.getBoundingClientRect().top - lastBookBottom
  })
  expect(gap).toBeLessThan(85)
  await card.scrollIntoViewIfNeeded()
  await expect(page.locator('.catalog-page')).not.toHaveAttribute('data-scrolling', 'true')
  await card.locator('.book-cover').hover()
  const panel = card.getByTestId('book-quick-view')
  await expect(panel).toBeVisible()
  const arrowBounds = await arrow.boundingBox()
  const panelBounds = await panel.boundingBox()
  const nextTitle = await second.getByRole('heading', { name: 'Para descobrir', exact: true }).boundingBox()
  const nextCover = await second.locator('.book-cover').first().boundingBox()
  expect(panelBounds!.x + panelBounds!.width).toBeLessThanOrEqual(arrowBounds!.x)
  expect(panelBounds!.y + panelBounds!.height).toBeGreaterThan(nextTitle!.y)
  expect(panelBounds!.y + panelBounds!.height).toBeLessThanOrEqual(nextCover!.y)
  const track = second.locator('.shelf-track')
  const before = await track.evaluate((el) => el.scrollLeft)
  await arrow.click()
  await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(before)
  await second.getByRole('button', { name: /Voltar/ }).click()
  await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeLessThanOrEqual(12)
})
