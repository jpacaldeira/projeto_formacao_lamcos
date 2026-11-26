import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('books', (table) => {
      table.text('access_block_reason').nullable()
      table.check(
        "access_block_reason IS NULL OR status <> 'published'",
        [],
        'books_blocked_access_publication_check'
      )
    })
  }

  async down() {
    this.schema.alterTable('books', (table) => {
      table.dropChecks(['books_blocked_access_publication_check'])
      table.dropColumn('access_block_reason')
    })
  }
}
