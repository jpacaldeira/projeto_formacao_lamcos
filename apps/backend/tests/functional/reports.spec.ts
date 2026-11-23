import { randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import Book from '#models/book'
import Category from '#models/category'
import { truncateDatabase } from '../helpers/database.js'

const sales: string = '/api/v1/reports/sales'
const csv: string = '/api/v1/reports/sales.csv'
const ranking: string = '/api/v1/reports/best-sellers'
const reading: string = '/api/v1/reports/reading'
const ratings: string = '/api/v1/reports/ratings'

function createUser(role: User['role']) {
  return User.create({
    fullName: 'Pessoa de teste',
    email: `${randomUUID()}@livraria.test`,
    password: 'SenhaSintetica123!',
    role,
    isActive: true,
  })
}

function createBook(title: string) {
  return Book.create({
    title,
    synopsis: 'Sinopse',
    publisher: 'Editora',
    publicationYear: 2026,
    pageCount: 20,
    language: 'pt-BR',
    price: '99.90',
    status: 'draft',
  })
}

async function insertOrder(
  userId: number,
  status: string,
  timestamp: string,
  items: [number, number][]
) {
  const total = items.reduce((sum, [, cents]) => sum + cents, 0)
  const [order] = await db
    .table('orders')
    .returning('id')
    .insert({
      user_id: userId,
      order_number: randomUUID().slice(0, 20),
      status,
      created_at: timestamp,
      updated_at: timestamp,
      payment_method: 'pix',
      total_amount: (total / 100).toFixed(2),
      refund_reason: status === 'refunded' ? 'Motivo de teste' : null,
    })
  await db.table('order_items').multiInsert(
    items.map(([bookId, cents]) => ({
      order_id: order.id,
      book_id: bookId,
      unit_price: (cents / 100).toFixed(2),
    }))
  )
}

test.group('Relatórios | Painel', (group) => {
  group.each.setup(() => truncateDatabase())

  test('restringe relatórios e CSV ao administrador', async ({ client }) => {
    for (const route of [sales, csv, ranking, reading, ratings]) {
      const anonymous = await client.get(route)
      anonymous.assertStatus(401)
    }
    for (const role of ['reader', 'editor', 'support'] as const) {
      const user = await createUser(role)
      for (const route of [sales, csv, ranking, reading, ratings]) {
        const restricted = await client.get(route).loginAs(user)
        restricted.assertStatus(403)
      }
    }
  })

  test('usa preço histórico, dia de Brasília e somente itens da categoria', async ({
    client,
    assert,
  }) => {
    const admin = await createUser('admin')
    const reader = await createUser('reader')
    const titleA = await createBook('Contos')
    const titleB = await createBook('Romance')
    const categoryA = await Category.create({ name: 'Contos', slug: 'contos', displayOrder: 0 })
    const categoryB = await Category.create({ name: 'Romance', slug: 'romance', displayOrder: 0 })
    await db.table('category_book').multiInsert([
      { book_id: titleA.id, category_id: categoryA.id },
      { book_id: titleA.id, category_id: categoryB.id },
      { book_id: titleB.id, category_id: categoryB.id },
    ])
    await insertOrder(reader.id, 'paid', '2026-11-23T03:00:00Z', [
      [titleA.id, 2000],
      [titleB.id, 4000],
    ])
    await insertOrder(reader.id, 'paid', '2026-11-23T04:00:00Z', [[titleA.id, 1000]])
    await insertOrder(reader.id, 'refunded', '2026-11-23T05:00:00Z', [
      [titleA.id, 500],
      [titleB.id, 700],
    ])
    await insertOrder(reader.id, 'pending', '2026-11-24T02:59:59Z', [[titleB.id, 1900]])
    await insertOrder(reader.id, 'paid', '2026-11-23T02:59:59Z', [[titleA.id, 9900]])
    await insertOrder(reader.id, 'paid', '2026-11-24T03:00:00Z', [[titleA.id, 9900]])
    const dates = { from: '2026-11-23', to: '2026-11-23' }
    const all = await client.get(sales).loginAs(admin).qs(dates)
    all.assertStatus(200)
    all.assertBodyContains({
      data: {
        orderCount: 4,
        paidCount: 2,
        refundedCount: 1,
        grossCents: 8200,
        refundCents: 1200,
        averageTicketCents: 2733,
      },
    })

    const filter = { ...dates, categoryId: categoryA.id }
    const filtered = await client.get(sales).loginAs(admin).qs(filter)
    filtered.assertStatus(200)
    filtered.assertBodyContains({
      data: {
        orderCount: 3,
        paidCount: 2,
        refundedCount: 1,
        grossCents: 3500,
        refundCents: 500,
        averageTicketCents: 1167,
        days: [
          {
            day: '2026-11-23',
            orderCount: 3,
            paidCount: 2,
            refundedCount: 1,
            grossCents: 3500,
            refundCents: 500,
            averageTicketCents: 1167,
          },
        ],
      },
    })
    const exported = await client.get(csv).loginAs(admin).qs(filter)
    exported.assertStatus(200)
    exported.assertHeader('content-disposition', 'attachment; filename="vendas.csv"')
    assert.include(exported.text(), '2026-11-23;3;2;1;35,00;5,00;11,67')

    const best = await client.get(ranking).loginAs(admin).qs(dates)
    best.assertStatus(200)
    best.assertBody({
      data: [
        { bookId: titleA.id, title: titleA.title, quantity: 2, revenueCents: 3000 },
        { bookId: titleB.id, title: titleB.title, quantity: 1, revenueCents: 4000 },
      ],
    })
    const byRevenue = await client
      .get(ranking)
      .loginAs(admin)
      .qs({ ...dates, sort: 'revenue' })
    byRevenue.assertStatus(200)
    byRevenue.assertBody({
      data: [
        { bookId: titleB.id, title: titleB.title, quantity: 1, revenueCents: 4000 },
        { bookId: titleA.id, title: titleA.title, quantity: 2, revenueCents: 3000 },
      ],
    })
    const categoryRank = await client.get(ranking).loginAs(admin).qs(filter)
    categoryRank.assertStatus(200)
    categoryRank.assertBody({
      data: [{ bookId: titleA.id, title: titleA.title, quantity: 2, revenueCents: 3000 }],
    })
    const invalid = await client
      .get(sales)
      .loginAs(admin)
      .qs({ from: '2026-02-31', to: '2026-11-23' })
    invalid.assertStatus(422)
  })

  test('conta leitores distintos em 30 dias e devolve médias de avaliações', async ({
    client,
    assert,
  }) => {
    const admin = await createUser('admin')
    const first = await createUser('reader')
    const second = await createUser('reader')
    const older = await createUser('reader')
    const titleA = await createBook('Obra A')
    const titleB = await createBook('Obra B')
    await db.from('books').where('id', titleA.id).update({ average_rating: 4.5 })
    const now = Date.now()
    const stale = new Date(now - 31 * 24 * 60 * 60 * 1000)
    const recent = new Date(now - 60 * 1000)
    await db.table('reading_progress').multiInsert([
      {
        user_id: first.id,
        book_id: titleA.id,
        position: '3',
        percentage: 20,
        last_device: 'web',
        updated_at: recent,
      },
      {
        user_id: second.id,
        book_id: titleA.id,
        position: '6',
        percentage: 40,
        last_device: 'web',
        updated_at: recent,
      },
      {
        user_id: first.id,
        book_id: titleB.id,
        position: '9',
        percentage: 75,
        last_device: 'web',
        updated_at: recent,
      },
      {
        user_id: older.id,
        book_id: titleB.id,
        position: '2',
        percentage: 10,
        last_device: 'web',
        updated_at: stale,
      },
    ])
    const result = await client.get(reading).loginAs(admin)
    result.assertStatus(200)
    result.assertBody({
      data: {
        activeReaders: 2,
        books: [
          { bookId: titleA.id, title: titleA.title, readers: 2, averagePercentage: 30 },
          { bookId: titleB.id, title: titleB.title, readers: 1, averagePercentage: 75 },
        ],
      },
    })
    const reviews = await client.get(ratings).loginAs(admin).qs({ perPage: 1 })
    reviews.assertStatus(200)
    assert.deepEqual((reviews.body() as { data: unknown }).data, [
      { id: titleA.id, title: titleA.title, averageRating: 4.5 },
    ])
  })
})
