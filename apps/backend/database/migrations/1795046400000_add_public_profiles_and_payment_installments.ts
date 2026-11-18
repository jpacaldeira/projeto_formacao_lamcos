import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('users', (table) => {
      table
        .integer('favorite_book_id')
        .nullable()
        .references('id')
        .inTable('books')
        .onDelete('SET NULL')
      table
        .integer('favorite_author_id')
        .nullable()
        .references('id')
        .inTable('authors')
        .onDelete('SET NULL')
      table.boolean('is_public').notNullable().defaultTo(false)
      table.boolean('show_read_count').notNullable().defaultTo(true)
    })
    this.schema.alterTable('orders', (table) => {
      table.integer('payment_installments').notNullable().defaultTo(1)
      table.check('payment_installments BETWEEN 1 AND 3', [], 'orders_payment_installments_check')
      table.check(
        "payment_method <> 'pix' OR payment_installments = 1",
        [],
        'orders_pix_installments_check'
      )
    })
  }

  async down() {
    this.schema.alterTable('orders', (table) => {
      table.dropChecks(['orders_payment_installments_check', 'orders_pix_installments_check'])
      table.dropColumn('payment_installments')
    })
    this.schema.alterTable('users', (table) => {
      table.dropColumn('favorite_book_id')
      table.dropColumn('favorite_author_id')
      table.dropColumn('is_public')
      table.dropColumn('show_read_count')
    })
  }
}
