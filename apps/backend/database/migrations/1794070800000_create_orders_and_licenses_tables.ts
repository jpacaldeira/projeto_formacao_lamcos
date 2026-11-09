import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('orders', (table) => {
      table.increments('id')
      table.string('order_number', 30).notNullable().unique()
      table.integer('user_id').notNullable().references('id').inTable('users').onDelete('RESTRICT')
      table
        .string('status', 255)
        .notNullable()
        .checkIn(['pending', 'paid', 'refused', 'cancelled', 'refunded'])
      table.string('payment_method', 255).notNullable().checkIn(['card', 'pix'])
      table.decimal('total_amount', 8, 2).notNullable()
      table.check('total_amount >= 0', [], 'orders_total_nonnegative')
      table.text('refund_reason').nullable()
      table.timestamp('created_at', { useTz: true, precision: 0 }).notNullable()
      table.timestamp('updated_at', { useTz: true, precision: 0 }).notNullable()
      table.index(['user_id', 'created_at'])
      table.check(
        "status <> 'refunded' OR (refund_reason IS NOT NULL AND length(trim(refund_reason)) > 0)",
        [],
        'orders_refund_reason_check'
      )
    })
    this.schema.createTable('order_items', (table) => {
      table.increments('id')
      table.integer('book_id').notNullable().references('id').inTable('books').onDelete('RESTRICT')
      table
        .integer('order_id')
        .notNullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
      table.decimal('unit_price', 8, 2).notNullable()
      table.check('unit_price >= 0', [], 'order_items_price_check')
      table.unique(['book_id', 'order_id'])
      table.index(['book_id'])
    })
    this.schema.createTable('licenses', (table) => {
      table.increments('id')
      table.integer('book_id').notNullable().references('id').inTable('books').onDelete('RESTRICT')
      table.integer('user_id').notNullable().references('id').inTable('users').onDelete('RESTRICT')
      table.string('origin', 255).notNullable().checkIn(['purchase', 'courtesy'])
      table.integer('order_id').nullable().references('id').inTable('orders').onDelete('RESTRICT')
      table.string('status', 255).notNullable().checkIn(['active', 'revoked'])
      table.timestamp('granted_at', { useTz: true, precision: 0 }).notNullable()
      table.timestamp('revoked_at', { useTz: true, precision: 0 }).nullable()
      table.integer('access_version').notNullable().defaultTo(1)
      table.check('access_version > 0', [], 'licenses_version_check')
      table.check(
        "(status = 'active' AND revoked_at IS NULL) OR (status = 'revoked' AND revoked_at IS NOT NULL)",
        [],
        'licenses_revocation_check'
      )
      table.check(
        "(origin = 'purchase' AND order_id IS NOT NULL) OR (origin = 'courtesy' AND order_id IS NULL)",
        [],
        'licenses_origin_order_consistency'
      )
      table.unique(['book_id', 'user_id'])
      table.index(['order_id'])
    })
  }
  async down() {
    this.schema.dropTableIfExists('licenses')
    this.schema.dropTableIfExists('order_items')
    this.schema.dropTableIfExists('orders')
  }
}
