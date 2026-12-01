import { test } from '@japa/runner'
import limiter from '@adonisjs/limiter/services/main'

test.group('Contrato de erros | API', (group) => {
  group.each.setup(async () => {
    await limiter.clear()
    return () => limiter.clear()
  })

  test('rota inexistente e falta de autenticação mantêm seus status', async ({
    client,
    assert,
  }) => {
    const missing = await client.get('/api/v1/nao-existe')
    missing.assertStatus(404)
    assert.deepEqual(missing.body(), { code: 'ROUTE_NOT_FOUND', message: 'Rota não encontrada.' })

    const unauthorized = await client.get('/api/v1/account/profile')
    unauthorized.assertStatus(401)
    assert.deepEqual(unauthorized.body(), {
      code: 'UNAUTHENTICATED',
      message: 'Faça login para continuar.',
    })
  })

  test('JSON inválido e falhas de validação têm corpos distintos', async ({ client, assert }) => {
    const malformed = await client
      .post('/api/v1/auth/signup')
      .unsafeJson('{"password":"valor-privado",}')
    malformed.assertStatus(400)
    assert.deepEqual(malformed.body(), {
      code: 'INVALID_JSON',
      message: 'Envie um JSON válido.',
    })

    const validation = await client.post('/api/v1/auth/signup').unsafeJson({})
    validation.assertStatus(422)
    validation.assertBodyContains({ code: 'VALIDATION_ERROR', fields: [{ field: 'email' }] })
  })

  test('credenciais inválidas e o limite de login preservam status e cabeçalhos', async ({
    client,
    assert,
  }) => {
    const invalid = await client
      .post('/api/v1/auth/login')
      .json({ email: 'ausente@livraria.test', password: 'SenhaTeste123!' })
    invalid.assertStatus(400)
    assert.deepEqual(invalid.body(), {
      code: 'INVALID_CREDENTIALS',
      message: 'E-mail ou senha inválidos.',
    })

    for (let i = 0; i < 4; i++) {
      const attempt = await client.post('/api/v1/auth/login').unsafeJson({ email: 'ausente@livraria.test' })
      attempt.assertStatus(422)
    }
    const other = await client.post('/api/v1/auth/login').unsafeJson({ email: 'outra@livraria.test' })
    other.assertStatus(422)

    const limited = await client
      .post('/api/v1/auth/login')
      .unsafeJson({ email: ' '.repeat(260) + 'AUSENTE@livraria.test' })
    limited.assertStatus(429)
    limited.assertHeader('retry-after')
    limited.assertHeader('x-ratelimit-limit', '5')
    limited.assertHeader('x-ratelimit-remaining', '0')
    limited.assertHeader('x-ratelimit-reset')
    assert.deepEqual(limited.body(), {
      code: 'RATE_LIMITED',
      message: 'Muitas solicitações. Tente novamente em instantes.',
    })
  })

  test('o teto por IP ainda se aplica a tentativas com contas diferentes', async ({ client }) => {
    for (let i = 0; i < 50; i++) {
      const attempt = await client.post('/api/v1/auth/login').unsafeJson({ email: `teste-${i}@livraria.test` })
      attempt.assertStatus(422)
    }
    const limited = await client.post('/api/v1/auth/login').unsafeJson({ email: 'outra@livraria.test' })
    limited.assertStatus(429)
    limited.assertHeader('retry-after')
    limited.assertHeader('x-ratelimit-limit', '50')
  })
})
