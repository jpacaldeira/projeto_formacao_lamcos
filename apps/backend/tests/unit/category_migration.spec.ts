import { test } from '@japa/runner'
import knex from 'knex'
import type { QueryClientContract } from '@adonisjs/lucid/types/database'
import CategoryMigration from '../../database/migrations/1793898000000_create_categories_table.js'

function migrationContext() {
  const queries: string[] = []
  const client = knex({ client: 'pg' })

  // Lucid e Knex reais; interceptamos somente o envio SQL, sem abrir conexão com PostgreSQL.
  Object.assign(client.client, {
    acquireConnection: async () => ({}),
    releaseConnection: async () => {},
    _query: async (_connection: unknown, query: { sql: string }) => {
      queries.push(query.sql)
      return { ...query, response: { rows: [], rowCount: 0 } }
    },
  })

  const db = {
    debug: false,
    connectionName: 'category-migration-regression',
    isTransaction: true,
    emitter: { hasListeners: () => false },
    get schema() {
      return client.schema
    },
  } as unknown as QueryClientContract

  return {
    queries,
    migration: (dryRun = false) => new CategoryMigration(db, 'categories', dryRun),
    close: () => client.destroy(),
  }
}

test.group('Categorias | execução da migration', (group) => {
  let context: ReturnType<typeof migrationContext>

  group.each.setup(() => {
    context = migrationContext()
    return () => context.close()
  })

  test('cria a tabela e suas restrições uma única vez', async ({ assert }) => {
    await context.migration().execUp()

    assert.lengthOf(
      context.queries.filter((sql) => sql.startsWith('create table ')),
      1
    )
    assert.equal(context.queries.length, new Set(context.queries).size)
  })

  test('reverte a tabela uma única vez', async ({ assert }) => {
    await context.migration().execDown()

    assert.deepEqual(context.queries, ['drop table "categories"'])
  })

  test('simula criação sem executar SQL', async ({ assert }) => {
    const queries = await context.migration(true).execUp()

    assert.isArray(queries)
    assert.isNotEmpty(queries)
    assert.isEmpty(context.queries)
  })

  test('simula reversão sem executar SQL', async ({ assert }) => {
    const queries = await context.migration(true).execDown()

    assert.deepEqual(queries, ['drop table "categories"'])
    assert.isEmpty(context.queries)
  })
})
