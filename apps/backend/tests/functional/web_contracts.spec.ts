import { randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import drive from '@adonisjs/drive/services/main'
import User from '#models/user'
import Book from '#models/book'
import Author from '#models/author'
import Category from '#models/category'
import Review from '#models/review'
import ReadingProgress from '#models/reading_progress'
import { truncateDatabase } from '../helpers/database.js'

type PublicReaderData = {
  readCount: number | null
  favoriteBook: { id: number; coverUrl: string | null }
  favoriteAuthor: { name: string }
  reviews: { comment: string | null; bookAuthor: string; bookCoverUrl: string | null }[]
}
type CreatedOrderData = {
  id: number
  paymentInstallments: number
  payments: number[]
  totalAmount: number
}
function responseData<T>(response: { body: () => unknown }): T {
  return (response.body() as { data: T }).data
}

async function reader() {
  return User.create({
    fullName: 'Leitora',
    email: `${randomUUID()}@livraria.test`,
    password: 'SenhaTeste123!',
    role: 'reader',
    isActive: true,
  })
}
async function title() {
  const book = await Book.create({
    title: 'Livro público',
    synopsis: 'Sinopse',
    language: 'pt-BR',
    publicationYear: 2026,
    pageCount: 10,
    publisher: 'Editora',
    price: '10.00',
    status: 'published',
    coverPath: 'cover.png',
    ebookPath: 'ebook.pdf',
    format: 'pdf',
  })
  const author = await Author.create({ name: 'Autora pública' })
  const category = await Category.create({ name: 'Categoria', slug: randomUUID(), displayOrder: 0 })
  await db.table('author_book').insert({ author_id: author.id, book_id: book.id })
  await db.table('category_book').insert({ category_id: category.id, book_id: book.id })
  return { book, author, category }
}

test.group('Integração web | contratos HTTP', (group) => {
  group.each.setup(() => truncateDatabase())

  test('catálogo expõe nomes em lote e seletores públicos paginados', async ({
    client,
    assert,
  }) => {
    const { book, author, category } = await title()
    const response = await client.get(`/api/v1/catalog/books/${book.id}`)
    response.assertStatus(200)
    response.assertBodyContains({
      data: {
        authorIds: [author.id],
        categoryIds: [category.id],
        authors: [{ id: author.id, name: author.name, photoUrl: null }],
        categories: [{ id: category.id, name: category.name }],
      },
    })
    const authors = await client.get('/api/v1/catalog/authors').qs({ perPage: 1 })
    authors.assertStatus(200)
    assert.deepEqual(authors.body().data, [{ id: author.id, name: author.name, photoUrl: null }])
    assert.property(authors.body(), 'metadata')
    const categories = await client.get('/api/v1/catalog/categories')
    categories.assertStatus(200)
    assert.deepEqual(categories.body().data, [{ id: category.id, name: category.name }])
  })

  test('perfil é privado por padrão; publicação filtra dados e permite ocultar contagem', async ({
    client,
    assert,
  }) => {
    const user = await reader()
    const { book, author } = await title()
    const url = `/api/v1/readers/${user.id}`
    const privateProfile = await client.get(url)
    privateProfile.assertStatus(404)
    await Review.create({
      userId: user.id,
      bookId: book.id,
      rating: 5,
      comment: 'Visível',
      moderationStatus: 'visible',
      hiddenReason: null,
    })
    await ReadingProgress.create({
      userId: user.id,
      bookId: book.id,
      percentage: '100.00',
      position: '10',
      lastDevice: 'web',
    })
    const updated = await client.patch('/api/v1/account/profile').loginAs(user).json({
      isPublic: true,
      favoriteBookId: book.id,
      favoriteAuthorId: author.id,
    })
    updated.assertStatus(200)
    updated.assertBodyContains({
      data: {
        favoriteBookId: book.id,
        favoriteAuthorId: author.id,
        favoriteAuthorName: author.name,
        isPublic: true,
        showReadCount: true,
      },
    })
    const publicProfile = await client.get(url)
    publicProfile.assertStatus(200)
    const payload = responseData<PublicReaderData>(publicProfile)
    assert.equal(payload.readCount, 1)
    assert.equal(payload.favoriteBook.id, book.id)
    assert.equal(payload.favoriteAuthor.name, author.name)
    assert.equal(payload.reviews[0].comment, 'Visível')
    assert.equal(payload.reviews[0].bookAuthor, author.name)
    assert.isString(payload.reviews[0].bookCoverUrl)
    assert.equal(payload.reviews[0].bookCoverUrl, payload.favoriteBook.coverUrl)
    for (const key of ['email', 'role', 'password', 'token', 'avatarPath', 'orders', 'licenses'])
      assert.notProperty(payload, key)
    const hidden = await client.patch('/api/v1/account/profile').loginAs(user).json({
      showReadCount: false,
      favoriteBookId: null,
      favoriteAuthorId: null,
    })
    hidden.assertStatus(200)
    const withoutCount = await client.get(url)
    withoutCount.assertBodyContains({
      data: { readCount: null, favoriteBook: null, favoriteAuthor: null },
    })
    const review = await Review.findByOrFail('userId', user.id)
    review.moderationStatus = 'hidden'
    review.hiddenReason = 'Moderação'
    await review.save()
    const withoutReview = await client.get(url)
    assert.deepEqual(responseData<PublicReaderData>(withoutReview).reviews, [])
    const closed = await client
      .patch('/api/v1/account/profile')
      .loginAs(user)
      .json({ isPublic: false })
    closed.assertStatus(200)
    const unavailable = await client.get(url)
    unavailable.assertStatus(404)
  })

  test('avatar público continua condicionado à privacidade em cada requisição', async ({
    client,
  }) => {
    using disk = drive.fake('avatars')
    const user = await reader()
    await disk.put('avatar.png', Buffer.from('89504e470d0a1a0a', 'hex'))
    user.avatarPath = 'avatar.png'
    user.isPublic = true
    await user.save()
    const url = `/api/v1/readers/${user.id}/avatar`
    const publicAvatar = await client.get(url)
    publicAvatar.assertStatus(200)
    publicAvatar.assertHeader('cache-control', 'private, no-store')
    user.isPublic = false
    await user.save()
    const privateAvatar = await client.get(url)
    privateAvatar.assertStatus(404)
    const direct = await client.get('/uploads/avatars/avatar.png')
    direct.assertStatus(404)
  })

  test('pedido persiste parcelas e conserva total em centavos; PIX rejeita mais de uma', async ({
    client,
    assert,
  }) => {
    using disk = drive.fake('ebooks')
    await disk.put('ebook.pdf', '%PDF-1.4\n%%EOF')
    const user = await reader()
    const { book } = await title()
    const response = await client
      .post('/api/v1/orders')
      .loginAs(user)
      .json({
        bookIds: [book.id],
        paymentMethod: 'card',
        paymentInstallments: 3,
      })
    response.assertStatus(201)
    const order = responseData<CreatedOrderData>(response)
    assert.equal(order.paymentInstallments, 3)
    assert.deepEqual(order.payments, [334, 333, 333])
    assert.equal(order.totalAmount, 10)
    const persisted = await client.get(`/api/v1/orders/${order.id}`).loginAs(user)
    persisted.assertBodyContains({ data: { paymentInstallments: 3, payments: [334, 333, 333] } })
    const pix = await client
      .post('/api/v1/orders')
      .loginAs(user)
      .json({
        bookIds: [book.id],
        paymentMethod: 'pix',
        paymentInstallments: 2,
      })
    pix.assertStatus(422)
    assert.equal((pix.body() as unknown as { code: string }).code, 'INVALID_PAYMENT_INSTALLMENTS')
  })
})
