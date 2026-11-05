import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'books'

  async up() {
    this.schema.createTable('books', (table) => {
      table.increments('id')

      table.string('isbn', 20).nullable().unique({ indexName: 'books_isbn_unique' })
      table.string('title', 255).notNullable()
      table.string('subtitle', 255).nullable()
      table.text('synopsis').notNullable()
      table.string('language', 10).notNullable()
      table.integer('page_count').notNullable()
      table.smallint('publication_year').notNullable()
      table.string('publisher', 255).notNullable()
      table.decimal('price', 8, 2).notNullable()
      table.decimal('promo_price', 8, 2).nullable()
      table.string('cover_path', 500).nullable()
      table.string('ebook_path', 500).nullable()
      table.string('format', 255).nullable().checkIn(['epub', 'pdf'], 'books_format_check')
      table
        .string('status', 255)
        .notNullable()
        .checkIn(['draft', 'published', 'unavailable'], 'books_status_check')
      table.decimal('average_rating', 8, 2).nullable()

      table.timestamp('created_at', { useTz: true, precision: 0 }).notNullable()
      table.timestamp('updated_at', { useTz: true, precision: 0 }).notNullable()
      table.timestamp('deleted_at', { useTz: true, precision: 0 }).nullable()

      table.check('"price" >= 0', [], 'books_price_nonnegative')
      table.check(
        '"promo_price" IS NULL OR ("promo_price" >= 0 AND "promo_price" < "price")',
        [],
        'books_promo_price_valid'
      )
      table.check('"page_count" > 0', [], 'books_page_count_positive')
      table.check('"publication_year" > 0', [], 'books_publication_year_positive')
    })

    this.schema.createTable('author_book', (table) => {
      table
        .integer('author_id')
        .notNullable()
        .references('id')
        .inTable('authors')
        .onDelete('RESTRICT')
      table.integer('book_id').notNullable().references('id').inTable('books').onDelete('RESTRICT')
      table.primary(['author_id', 'book_id'])
    })

    this.schema.createTable('category_book', (table) => {
      table
        .integer('category_id')
        .notNullable()
        .references('id')
        .inTable('categories')
        .onDelete('RESTRICT')
      table.integer('book_id').notNullable().references('id').inTable('books').onDelete('RESTRICT')
      table.primary(['category_id', 'book_id'])
    })
  }

  async down() {
    this.schema.dropTableIfExists('category_book')
    this.schema.dropTableIfExists('author_book')
    this.schema.dropTableIfExists(this.tableName)
  }
}
