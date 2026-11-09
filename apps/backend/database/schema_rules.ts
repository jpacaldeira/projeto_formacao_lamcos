import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  tables: {
    reviews: {
      columns: {
        moderation_status: { decorators: [{ name: '@column' }], tsType: "'visible' | 'hidden'" },
      },
    },
    annotations: {
      columns: {
        type: { decorators: [{ name: '@column' }], tsType: "'bookmark' | 'highlight'" },
      },
    },
    orders: {
      columns: {
        status: {
          decorators: [{ name: '@column' }],
          tsType: "'pending' | 'paid' | 'refused' | 'cancelled' | 'refunded'",
        },
        payment_method: { decorators: [{ name: '@column' }], tsType: "'card' | 'pix'" },
      },
    },
    licenses: {
      columns: {
        status: { decorators: [{ name: '@column' }], tsType: "'active' | 'revoked'" },
        origin: { decorators: [{ name: '@column' }], tsType: "'purchase' | 'courtesy'" },
      },
    },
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
