import app from '@adonisjs/core/services/app'

export async function databaseCommand(command: string, args: string[] = []) {
  if (!app.inTest) throw new Error('A preparação do banco só pode ser usada em testes.')
  const ace = await app.container.make('ace')
  const result = await ace.exec(command, args)
  if (result.exitCode)
    throw result.error || new Error(`${command} falhou na preparação dos testes.`)
}

export function truncateDatabase() {
  return databaseCommand('db:truncate')
}
