import { test } from '@japa/runner'
import type { HttpContext } from '@adonisjs/core/http'
import HttpExceptionHandler from '#exceptions/handler'
import { safeLogError } from '#exceptions/logged_error'

test('preserva o código de diagnóstico sem registrar detalhes de erros ou URLs assinadas', async ({ assert }) => {
  const error = Object.assign(new Error('Mensagem privada da operação'), {
    code: '23505',
    detail: 'Key (email)=(pessoa@example.test) already exists.',
    query: 'SQL com dados do usuário',
  })
  assert.deepEqual(safeLogError(error), { code: '23505' })

  const records: unknown[][] = []
  const context = {
    request: { id: () => 'teste-orelha', method: () => 'POST', url: () => '/api/v1/users?signature=fixture' },
    route: { pattern: '/api/v1/users' },
    logger: { log: (...entry: unknown[]) => records.push(entry) },
  } as unknown as HttpContext

  await new HttpExceptionHandler().report(error, context)
  assert.deepEqual(records, [[
    'error',
    { 'x-request-id': 'teste-orelha', code: '23505', status: 500, method: 'POST', route: '/api/v1/users' },
    'Falha ao processar requisição HTTP.',
  ]])
})
