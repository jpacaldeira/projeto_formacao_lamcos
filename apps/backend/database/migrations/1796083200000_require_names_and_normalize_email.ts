import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.defer(async (client) => {
      await client.rawQuery('LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE')
      const conflicts = await client.rawQuery(
        'SELECT 1 FROM users GROUP BY lower(btrim(email)) HAVING count(*) > 1 LIMIT 1'
      )
      if (conflicts.rows.length)
        throw new Error(
          'Há contas com e-mails equivalentes. Resolva os conflitos antes da migração.'
        )

      const missingNames = await client.rawQuery(
        "SELECT 1 FROM users WHERE full_name IS NULL OR full_name !~ '[^[:space:]]' LIMIT 1"
      )
      if (missingNames.rows.length)
        throw new Error('Há contas sem nome completo. Preencha os nomes antes da migração.')

      await client.rawQuery(
        'UPDATE users SET email = lower(btrim(email)) WHERE email <> lower(btrim(email))'
      )
      await client.rawQuery(`
        ALTER TABLE users
          ALTER COLUMN full_name SET NOT NULL,
          ADD CONSTRAINT users_full_name_nonblank CHECK (full_name ~ '[^[:space:]]'),
          ADD CONSTRAINT users_email_normalized CHECK (email = lower(btrim(email)))
      `)
    })
  }

  async down() {
    this.schema.raw(`
      ALTER TABLE users
        ALTER COLUMN full_name DROP NOT NULL,
        DROP CONSTRAINT users_full_name_nonblank,
        DROP CONSTRAINT users_email_normalized
    `)
  }
}
