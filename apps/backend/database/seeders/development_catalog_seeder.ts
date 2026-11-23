import { readFile, stat } from 'node:fs/promises'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import drive from '@adonisjs/drive/services/main'
import Author from '#models/author'
import Book from '#models/book'
import Category from '#models/category'
import { slugifyCategoryName } from '#services/category_slug'

const collections = [
  { folder: 'demo-catalog', publisher: 'Orelha · Demonstração' },
  { folder: 'public-domain', publisher: 'Orelha · Domínio Público' },
]
type DemoBook = {
  key: string
  title: string
  author: string
  category: string
  price: number
  format: 'epub' | 'pdf'
  year: number
  pageCount?: number
  synopsis: string
}

async function ensureAsset(disk: 'bookCovers' | 'ebooks', key: string, folder: URL) {
  const storage = drive.use(disk)
  const source = new URL(key, folder)
  const { size } = await stat(source)
  if (await storage.exists(key)) {
    const stored = await storage.getMetaData(key)
    if (stored.contentLength === size) return
  }
  await storage.put(key, await readFile(source))
}

async function updateOriginalFreePrice(
  trx: TransactionClientContract,
  bookId: number,
  price: string
) {
  const priceEdits = trx
    .from('audit_logs')
    .select('id')
    .where({ entity_type: 'books', entity_id: bookId, action: 'update' })
    .whereRaw("old_values->>'price' IS DISTINCT FROM new_values->>'price'")
  await trx
    .from('books')
    .where({ id: bookId, price: 0 })
    .whereNull('deleted_at')
    .whereNull('promo_price')
    .whereNotExists(priceEdits)
    .update({ price, updated_at: new Date() })
}

export default class DevelopmentCatalogSeeder extends BaseSeeder {
  static environment = ['development']

  async run() {
    const groups = await Promise.all(
      collections.map(async ({ folder, publisher }) => {
        const fixture = new URL(`../fixtures/${folder}/`, import.meta.url)
        const books = JSON.parse(
          await readFile(new URL('books.json', fixture), 'utf8')
        ) as DemoBook[]
        return books.map((sample) => ({ sample, folder, publisher, fixture }))
      })
    )

    await db.transaction(async (trx) => {
      await trx.rawQuery('SELECT pg_advisory_xact_lock(hashtext(?))', [
        'orelha-development-catalog',
      ])
      for (const { sample, folder, publisher, fixture } of groups.flat()) {
        const coverPath = sample.key + '.png'
        const ebookPath = sample.key + '.' + sample.format
        const price = (sample.price / 100).toFixed(2)
        const existing = await Book.query({ client: trx })
          .where('coverPath', coverPath)
          .orWhere('ebookPath', ebookPath)
          .orWhere((query) => query.where({ publisher, title: sample.title }))
          .first()

        if (!existing || existing.coverPath === coverPath)
          await ensureAsset('bookCovers', coverPath, fixture)
        if (!existing || existing.ebookPath === ebookPath)
          await ensureAsset('ebooks', ebookPath, fixture)
        if (existing) {
          if (
            folder === 'public-domain' &&
            (existing.coverPath === coverPath || existing.ebookPath === ebookPath)
          ) {
            await updateOriginalFreePrice(trx, existing.id, price)
          }
          continue
        }

        const author = await Author.firstOrCreate({ name: sample.author }, {}, { client: trx })
        const categoryByName = await Category.query({ client: trx })
          .whereRaw('LOWER(name) = LOWER(?)', [sample.category])
          .first()
        let category = categoryByName
        if (!category) {
          const base = slugifyCategoryName(sample.category)
          let slug = base
          for (
            let suffix = 2;
            await Category.query({ client: trx }).where('slug', slug).first();
            suffix++
          )
            slug = `${base}-${suffix}`
          category = await Category.create(
            { name: sample.category, slug, displayOrder: 0 },
            { client: trx }
          )
        }
        const book = await Book.create(
          {
            title: sample.title,
            synopsis: sample.synopsis,
            language: 'pt-BR',
            pageCount: sample.pageCount ?? 1,
            publicationYear: sample.year,
            publisher,
            price,
            format: sample.format,
            status: 'published',
            coverPath,
            ebookPath,
          },
          { client: trx }
        )
        await trx.table('author_book').insert({ author_id: author.id, book_id: book.id })
        await trx.table('category_book').insert({ category_id: category.id, book_id: book.id })
      }
    })
  }
}
