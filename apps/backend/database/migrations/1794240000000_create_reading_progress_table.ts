import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'reading_progress'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('book_id').notNullable().references('id').inTable('books').onDelete('RESTRICT')
      table.integer('user_id').notNullable().references('id').inTable('users').onDelete('RESTRICT')
      table.text('position').notNullable()
      table.decimal('percentage', 8, 2).notNullable()
      table.string('last_device', 50).notNullable()
      table.timestamp('updated_at', { useTz: true, precision: 3 }).notNullable()
      table.unique(['book_id', 'user_id'])
      table.index(['book_id'])
      table.check('percentage >= 0 AND percentage <= 100', [], 'reading_progress_percentage_range')
    })
  }

  async down() {
    this.schema.dropTableIfExists(this.tableName)
  }
}
