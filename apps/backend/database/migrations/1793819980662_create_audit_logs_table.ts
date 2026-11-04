import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'audit_logs'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('user_id').notNullable().references('id').inTable('users').onDelete('RESTRICT')
      table.string('action', 50).notNullable()
      table.string('entity_type', 50).notNullable()
      table.integer('entity_id').notNullable()
      table.jsonb('old_values').nullable()
      table.jsonb('new_values').nullable()
      table
        .timestamp('created_at', { useTz: true, precision: 3 })
        .notNullable()
        .defaultTo(this.now(3))
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
