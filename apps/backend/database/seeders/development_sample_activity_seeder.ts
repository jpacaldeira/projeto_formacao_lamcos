import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DateTime } from 'luxon'
import Book from '#models/book'
import License from '#models/license'
import User from '#models/user'
import type Order from '#models/order'
import CommerceService from '#services/commerce_service'
import ReviewService from '#services/review_service'
import { CommerceError } from '#exceptions/commerce_error'
import DevelopmentCatalogSeeder from './development_catalog_seeder.js'
import DevelopmentUsersSeeder, { demoReaders } from './development_users_seeder.js'

type DemoReader = keyof typeof demoReaders
type DemoOrder = {
  number: string
  reader: DemoReader
  books: string[]
  daysAgo: number
  status: Order['status']
  paymentMethod: Order['paymentMethod']
  paymentInstallments?: number
}

const orders: DemoOrder[] = [
  {
    number: 'ORD-DEMO-01',
    reader: 'clara',
    books: ['orelha-demo-01', 'orelha-dp-alienista', 'orelha-dp-ursula'],
    daysAgo: 1,
    status: 'paid',
    paymentMethod: 'card',
    paymentInstallments: 3,
  },
  {
    number: 'ORD-DEMO-02',
    reader: 'rafael',
    books: ['orelha-demo-02', 'orelha-dp-policarpo', 'orelha-dp-falencia'],
    daysAgo: 4,
    status: 'paid',
    paymentMethod: 'pix',
  },
  {
    number: 'ORD-DEMO-03',
    reader: 'beatriz',
    books: ['orelha-demo-07', 'orelha-dp-alienista', 'orelha-dp-ursula'],
    daysAgo: 10,
    status: 'paid',
    paymentMethod: 'card',
  },
  {
    number: 'ORD-DEMO-04',
    reader: 'clara',
    books: ['orelha-demo-03'],
    daysAgo: 0,
    status: 'pending',
    paymentMethod: 'pix',
  },
  {
    number: 'ORD-DEMO-05',
    reader: 'rafael',
    books: ['orelha-demo-06'],
    daysAgo: 0,
    status: 'refused',
    paymentMethod: 'card',
  },
  {
    number: 'ORD-DEMO-06',
    reader: 'clara',
    books: ['orelha-demo-04'],
    daysAgo: 2,
    status: 'cancelled',
    paymentMethod: 'pix',
  },
  {
    number: 'ORD-DEMO-07',
    reader: 'rafael',
    books: ['orelha-demo-05'],
    daysAgo: 5,
    status: 'refunded',
    paymentMethod: 'pix',
  },
]

const reviews = [
  {
    reader: 'clara',
    book: 'orelha-dp-alienista',
    rating: 5,
    comment: 'A ironia vai crescendo até a gente desconfiar das certezas de todo mundo em Itaguaí.',
  },
  {
    reader: 'beatriz',
    book: 'orelha-dp-alienista',
    rating: 4,
    comment: 'Li de uma vez. A cidade funciona quase como uma personagem.',
  },
  {
    reader: 'clara',
    book: 'orelha-dp-ursula',
    rating: 5,
    comment: 'Os capítulos em que Túlio e Susana tomam a palavra foram os que mais ficaram comigo.',
  },
  {
    reader: 'beatriz',
    book: 'orelha-dp-ursula',
    rating: 4,
    comment: 'O romance ganha outra dimensão quando as personagens contam suas próprias histórias.',
  },
  {
    reader: 'rafael',
    book: 'orelha-dp-policarpo',
    rating: 5,
    comment:
      'Comecei rindo das ideias do Policarpo e terminei pensando no preço que ele paga por levá-las a sério.',
  },
  {
    reader: 'rafael',
    book: 'orelha-dp-falencia',
    rating: 4,
    comment: 'Gostei de acompanhar como cada pessoa da casa encara a mudança de fortuna.',
  },
] satisfies { reader: DemoReader; book: string; rating: number; comment: string }[]

export default class DevelopmentSampleActivitySeeder extends BaseSeeder {
  static environment = ['development']

  async run() {
    await new DevelopmentCatalogSeeder(this.client).run()
    await new DevelopmentUsersSeeder(this.client).run()

    const paths = [...new Set(orders.flatMap((entry) => entry.books))].map((key) => `${key}.png`)
    const books = await Book.query()
      .whereIn('cover_path', paths)
      .whereIn('publisher', ['Orelha · Demonstração', 'Orelha · Domínio Público'])
      .where('status', 'published')
      .whereNull('deleted_at')
    const bookIds = new Map(books.map((book) => [book.coverPath, book.id]))
    const readers = await User.query()
      .whereIn(
        'email',
        Object.values(demoReaders).map(({ email }) => email)
      )
      .where({ isActive: true, role: 'reader' })
    const accounts = new Map(readers.map((reader) => [reader.email, reader]))
    const support = await User.query()
      .where({ email: 'support@livraria.test', isActive: true })
      .whereIn('role', ['admin', 'support'])
      .first()

    for (const sample of orders) {
      const reader = accounts.get(demoReaders[sample.reader].email)
      const ids = sample.books.map((key) => bookIds.get(`${key}.png`))
      if (!reader || !ids.every((id) => id !== undefined)) continue
      if (sample.status === 'refunded' && !support) continue
      await this.seedOrder(reader, ids, sample, support)
    }

    const seededLicenses = await License.query()
      .join('orders', 'orders.id', 'licenses.order_id')
      .select('licenses.user_id', 'licenses.book_id')
      .where('licenses.origin', 'purchase')
      .where('licenses.status', 'active')
      .whereIn(
        'orders.order_number',
        orders.map(({ number }) => number)
      )
    const eligibleForReview = new Set(
      seededLicenses.map(({ userId, bookId }) => `${userId}:${bookId}`)
    )
    for (const sample of reviews) {
      const reader = accounts.get(demoReaders[sample.reader].email)
      const id = bookIds.get(`${sample.book}.png`)
      if (!reader || id === undefined || !eligibleForReview.has(`${reader.id}:${id}`)) continue
      try {
        await ReviewService.write(reader, id, 'create', {
          rating: sample.rating,
          comment: sample.comment,
        })
      } catch (error) {
        if (!(error instanceof CommerceError)) throw error
        if (error.code !== 'REVIEW_ALREADY_EXISTS' && error.code !== 'LIBRARY_BOOK_NOT_FOUND')
          throw error
      }
    }
  }

  private async seedOrder(
    reader: User,
    bookIds: number[],
    sample: DemoOrder,
    support: User | null
  ) {
    try {
      let order = await CommerceService.create(
        reader,
        {
          bookIds,
          paymentMethod: sample.paymentMethod,
          paymentInstallments: sample.paymentInstallments,
        },
        {
          orderNumber: sample.number,
          createdAt: DateTime.utc().minus({ days: sample.daysAgo }),
        }
      )
      if (order.status === 'pending') {
        if (sample.status === 'cancelled') await CommerceService.cancel(reader, order.id)
        if (sample.status === 'refused') await CommerceService.simulate(reader, order.id, 'refused')
        if (sample.status === 'paid' || sample.status === 'refunded')
          order = await CommerceService.simulate(reader, order.id, 'approved', {
            preserveRevokedLicenses: true,
          })
      }
      if (sample.status === 'refunded' && order.status === 'paid' && support)
        await CommerceService.refund(support, order.id, 'Reembolso de demonstração.')
    } catch (error) {
      if (!(error instanceof CommerceError)) throw error
      // A loja pode ter modificado os títulos ou os pedidos de demonstração desde a primeira carga.
      if (
        [
          'BOOK_ALREADY_OWNED',
          'BOOK_UNAVAILABLE',
          'DEMO_ORDER_ALREADY_ASSIGNED',
          'INVALID_ORDER_TRANSITION',
        ].includes(error.code)
      )
        return
      throw error
    }
  }
}
