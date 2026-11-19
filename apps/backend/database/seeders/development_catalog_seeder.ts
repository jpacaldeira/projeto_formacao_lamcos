import { readFile } from 'node:fs/promises'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import db from '@adonisjs/lucid/services/db'
import drive from '@adonisjs/drive/services/main'
import Author from '#models/author'
import Book from '#models/book'
import Category from '#models/category'
import { slugifyCategoryName } from '#services/category_slug'

const publisher = 'Orelha · Demonstração'
const fixture = new URL('../fixtures/demo-catalog/', import.meta.url)
type DemoBook = {
  key: string
  title: string
  author: string
  category: string
  price: number
  format: 'epub' | 'pdf'
  year: number
  synopsis: string
}

export default class DevelopmentCatalogSeeder extends BaseSeeder {
  static environment = ['development']

  async run() {
    const books = JSON.parse(await readFile(new URL('books.json', fixture), 'utf8')) as DemoBook[]

    await db.transaction(async (trx) => {
      await trx.rawQuery('SELECT pg_advisory_xact_lock(hashtext(?))', [
        'orelha-development-catalog',
      ])
      for (const sample of books) {
        const coverPath = sample.key + '.png'
        const ebookPath = sample.key + '.' + sample.format
        const existing = await Book.query({ client: trx })
          .where('publisher', publisher)
          .where((query) => query.where('title', sample.title).orWhere('coverPath', coverPath))
          .first()

        if (!existing || existing.coverPath === coverPath) {
          const covers = drive.use('bookCovers')
          if (!(await covers.exists(coverPath)))
            await covers.put(coverPath, await readFile(new URL(coverPath, fixture)))
        }
        if (!existing || existing.ebookPath === ebookPath) {
          const ebooks = drive.use('ebooks')
          if (!(await ebooks.exists(ebookPath)))
            await ebooks.put(ebookPath, await readFile(new URL(ebookPath, fixture)))
        }
        if (existing) continue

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
            pageCount: 1,
            publicationYear: sample.year,
            publisher,
            price: (sample.price / 100).toFixed(2),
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
