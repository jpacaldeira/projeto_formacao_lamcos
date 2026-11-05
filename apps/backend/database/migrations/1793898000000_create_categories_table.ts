import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'categories'

  async up() {
    await this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.string('name', 255).notNullable()
      table.string('slug', 255).notNullable()
      table.text('description').nullable()
      table.integer('parent_id').nullable()
      table.integer('display_order').notNullable().defaultTo(0)

      table.unique(['slug'], { indexName: 'categories_slug_unique' })
      table.index(['parent_id'], 'categories_parent_id_index')
      table
        .foreign('parent_id', 'categories_parent_id_foreign')
        .references('id')
        .inTable(this.tableName)
        .onDelete('RESTRICT')
    })

    await this.schema.raw(
      'CREATE UNIQUE INDEX categories_name_lower_unique ON categories (LOWER(name))'
    )
    await this.schema.raw(
      'ALTER TABLE categories ADD CONSTRAINT categories_display_order_nonnegative CHECK (display_order >= 0)'
    )
  }

  async down() {
    await this.schema.dropTable(this.tableName)
  }
}