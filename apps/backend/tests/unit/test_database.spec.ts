import { test } from '@japa/runner'
import { assertSafeTestDatabase } from '../helpers/database.js'

test.group('Integridade | segurança do banco de testes', () => {
  test('aceita os bancos dedicados documentados em ambiente de testes', ({ assert }) => {
    for (const database of ['livraria_test', 'livraria_books_test', 'livraria_integrity_test']) {
      assert.doesNotThrow(() =>
        assertSafeTestDatabase(true, { client: 'pg', connection: { database } })
      )
    }
  })

  test('bloqueia outro ambiente e conexões sem identidade segura', ({ assert }) => {
    const dedicated = { client: 'pg', connection: { database: 'livraria_test' } }
    assert.throws(() => assertSafeTestDatabase(false, dedicated))
    for (const config of [
      undefined,
      { client: 'pg', connection: { database: 'livraria' } },
      { client: 'pg', connection: { database: 'livraria_test_backup' } },
      { client: 'pg', connection: 'postgres://localhost/livraria_test' },
      {
        client: 'pg',
        connection: { database: 'livraria_test', connectionString: 'postgres://other/db' },
      },
      { client: 'sqlite3', connection: { database: 'livraria_test' } },
      { ...dedicated, replicas: { read: [] } },
    ]) {
      assert.throws(() => assertSafeTestDatabase(true, config))
    }
  })
})
