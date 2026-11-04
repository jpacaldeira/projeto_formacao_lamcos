import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  tables: {
    users: {
      columns: {
        role: {
          decorators: [{ name: '@column' }],
          tsType: "'admin' | 'editor' | 'support' | 'reader'",
        },
      },
    },
  },
} satisfies SchemaRules
