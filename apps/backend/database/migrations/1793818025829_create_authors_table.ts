import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'authors'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')

      // Nomes podem se repetir; a API vai alertar sobre possíveis duplicidades.
      table.string('name', 255).notNullable()
      table.text('bio').nullable()
      table.string('nationality', 100).nullable()
      table.string('photo_path', 500).nullable()
      table.date('birth_date').nullable()

      table.timestamp('created_at', { useTz: true, precision: 3 }).notNullable()
      table.timestamp('updated_at', { useTz: true, precision: 3 }).notNullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
