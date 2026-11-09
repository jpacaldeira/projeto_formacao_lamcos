import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'annotations'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('book_id').notNullable().references('id').inTable('books').onDelete('RESTRICT')
      table.integer('user_id').notNullable().references('id').inTable('users').onDelete('RESTRICT')
      table.string('type', 255).notNullable().checkIn(['bookmark', 'highlight'])
      table.text('start_position').notNullable()
      table.text('end_position').nullable()
      table.text('highlighted_text').nullable()
      table.text('note').nullable()
      table.string('color', 20).notNullable()
      table.timestamp('created_at', { useTz: true, precision: 3 }).notNullable()
      table.timestamp('updated_at', { useTz: true, precision: 3 }).notNullable()
      table.index(['book_id', 'user_id'])
      table.check('length(trim(start_position)) > 0', [], 'annotations_start_not_empty')
      table.check("color ~ '^#[0-9A-Fa-f]{6}$'", [], 'annotations_color_hex')
      table.check(
        "(type = 'bookmark' AND end_position IS NULL AND highlighted_text IS NULL) OR " +
          "(type = 'highlight' AND end_position IS NOT NULL AND length(trim(end_position)) > 0 " +
          'AND highlighted_text IS NOT NULL AND length(trim(highlighted_text)) > 0)',
        [],
        'annotations_type_fields_check'
      )
    })
  }

  async down() {
    this.schema.dropTableIfExists(this.tableName)
  }
}
