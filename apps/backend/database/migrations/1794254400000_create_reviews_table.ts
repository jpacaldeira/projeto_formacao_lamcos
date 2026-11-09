import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('reviews', (table) => {
      table.increments('id')
      table.integer('book_id').notNullable().references('id').inTable('books').onDelete('RESTRICT')
      table.integer('user_id').notNullable().references('id').inTable('users').onDelete('RESTRICT')
      table.smallint('rating').notNullable()
      table.check('rating BETWEEN 1 AND 5', [], 'reviews_rating_range')
      table.string('comment', 1000).nullable()
      table
        .string('moderation_status', 255)
        .notNullable()
        .defaultTo('visible')
        .checkIn(['visible', 'hidden'])
      table.text('hidden_reason').nullable()
      table.check(
        "(moderation_status = 'visible' AND hidden_reason IS NULL) OR (moderation_status = 'hidden' AND hidden_reason IS NOT NULL AND length(trim(hidden_reason)) > 0)",
        [],
        'reviews_hidden_reason_check'
      )
      table.timestamp('created_at', { useTz: true, precision: 3 }).notNullable()
      table.timestamp('updated_at', { useTz: true, precision: 3 }).notNullable()
      table.unique(['book_id', 'user_id'])
      table.index(['book_id'])
    })
  }
  async down() {
    this.schema.dropTableIfExists('reviews')
  }
}
