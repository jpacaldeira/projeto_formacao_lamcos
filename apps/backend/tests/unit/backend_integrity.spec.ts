import { mock } from 'node:test'
import { test } from '@japa/runner'
import { HttpContextFactory, RequestFactory } from '@adonisjs/core/factories/http'
import { ExceptionHandler } from '@adonisjs/core/http'
import HttpExceptionHandler from '#exceptions/handler'
import AuthorsController from '#controllers/authors_controller'
import AuthorService from '#services/author_service'

test.group('Integridade | classificação dos erros de banco', () => {
  test('constraint de e-mail duplicado retorna o contrato de validação', async ({ assert }) => {
    const ctx = new HttpContextFactory().create()
    await new HttpExceptionHandler().handle(
      Object.assign(new Error('duplicate key'), {
        code: '23505',
        constraint: 'users_email_unique',
      }),
      ctx
    )
    assert.equal(ctx.response.getStatus(), 422)
    const body = ctx.response.getBody()
    assert.equal(body.code, 'VALIDATION_ERROR')
    assert.equal(body.fields[0].field, 'email')
    assert.equal(body.fields[0].rule, 'database.unique')
  })

  test('outra constraint única continua com o tratamento original', async ({ assert }) => {
    const failure = Object.assign(new Error('unrelated unique'), {
      code: '23505',
      constraint: 'categories_slug_unique',
    })
    const delegated = mock.method(
      ExceptionHandler.prototype,
      'handle',
      async (error: unknown) => error
    )
    try {
      const result = await new HttpExceptionHandler().handle(
        failure,
        new HttpContextFactory().create()
      )
      assert.strictEqual(result, failure)
    } finally {
      delegated.mock.restore()
    }
  })

  test('FK da auditoria não se transforma em livro vinculado', async ({ assert }) => {
    for (const code of ['23503', '23001']) {
      const failure = Object.assign(new Error('audit actor missing'), {
        code,
        table: 'audit_logs',
        constraint: 'audit_logs_user_id_foreign',
      })
      const mutation = mock.method(AuthorService, 'destroy', async () => {
        throw failure
      })
      try {
        const ctx = new HttpContextFactory().create()
        ctx.params = { id: '1' }
        Object.assign(ctx, { auth: { getUserOrFail: () => ({ id: 1 }) } })
        let propagated: unknown
        try {
          await new AuthorsController().destroy(ctx)
        } catch (error) {
          propagated = error
        }
        assert.strictEqual(propagated, failure)
      } finally {
        mutation.mock.restore()
      }
    }
  })

  test('erro interno na API omite os detalhes da exceção', async ({ assert }) => {
    const request = new RequestFactory().merge({ url: '/api/v1/catalog/books' }).create()
    const ctx = new HttpContextFactory().merge({ request }).create()
    await new HttpExceptionHandler().handle(new Error('consulta SQL com dados internos'), ctx)
    assert.equal(ctx.response.getStatus(), 500)
    assert.deepEqual(ctx.response.getBody(), {
      code: 'INTERNAL_ERROR',
      message: 'Não foi possível concluir a solicitação.',
    })
  })
})
