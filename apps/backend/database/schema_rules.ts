import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  tables: {
    books: {
      columns: {
        status: {
          decorators: [{ name: '@column' }],
          tsType: "'draft' | 'published' | 'unavailable'",
        },
        format: {
          decorators: [{ name: '@column' }],
          tsType: "'epub' | 'pdf'",
        },
      },
    },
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
