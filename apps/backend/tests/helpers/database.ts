import app from '@adonisjs/core/services/app'
import db from '@adonisjs/lucid/services/db'

export function assertSafeTestDatabase(inTest: boolean, config: unknown): void {
  const settings = config as
    | {
        client?: unknown
        connection?: { database?: unknown; connectionString?: unknown }
        replicas?: unknown
      }
    | undefined
  const connection = settings?.connection
  if (
    !inTest ||
    settings?.client !== 'pg' ||
    !connection ||
    typeof connection !== 'object' ||
    'connectionString' in connection ||
    settings.replicas !== undefined ||
    typeof connection.database !== 'string' ||
    !/^livraria(?:_[a-z0-9]+)*_test$/.test(connection.database)
  ) {
    throw new Error(
      'Operação destrutiva bloqueada: use NODE_ENV=test e um banco PostgreSQL dedicado livraria_test ou livraria_<etapa>_test.'
    )
  }
}

export async function databaseCommand(command: string, args: string[] = []) {
  assertSafeTestDatabase(app.inTest, db.getRawConnection(db.primaryConnectionName)?.config)
  const ace = await app.container.make('ace')
  const result = await ace.exec(command, args)
  if (result.exitCode)
    throw result.error || new Error(`${command} falhou na preparação dos testes.`)
}

export function truncateDatabase() {
  return databaseCommand('db:truncate')
}
