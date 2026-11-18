import { mock } from 'node:test'
import { test } from '@japa/runner'
import { HttpContextFactory } from '@adonisjs/core/factories/http'
import User from '#models/user'
import ReadersController from '#controllers/readers_controller'
import CommerceService from '#services/commerce_service'
import { paymentAmounts } from '#transformers/order_transformer'
import { createOrderValidator } from '#validators/commerce'
import { updateProfileValidator } from '#validators/user_management'

test.group('Integração web | contratos sem banco', () => {
  test('parcelas conservam todos os centavos e distribuem o resto primeiro', ({ assert }) => {
    assert.deepEqual(paymentAmounts('10.00', 3), [334, 333, 333])
    assert.deepEqual(paymentAmounts('10.01', 3), [334, 334, 333])
    assert.deepEqual(paymentAmounts('0.01', 3), [1, 0, 0])
    assert.deepEqual(paymentAmounts('29.90', 1), [2990])
    assert.deepEqual(paymentAmounts('999999.99', 3), [33333333, 33333333, 33333333])
  })

  test('PIX rejeita parcelamento antes de abrir transação ou tocar no banco', async ({
    assert,
  }) => {
    await assert.rejects(
      () =>
        CommerceService.create(
          { id: 1, role: 'reader' },
          {
            bookIds: [1],
            paymentMethod: 'pix',
            paymentInstallments: 2,
          }
        ),
      'Escolha de uma a três parcelas no cartão; PIX permite somente uma.'
    )
  })

  test('validator aceita favoritos nulos, privacidade e limites de parcelas', async ({
    assert,
  }) => {
    assert.deepEqual(
      await updateProfileValidator.validate({
        favoriteBookId: null,
        favoriteAuthorId: null,
        isPublic: false,
        showReadCount: true,
      }),
      { favoriteBookId: null, favoriteAuthorId: null, isPublic: false, showReadCount: true }
    )
    for (const paymentInstallments of [0, 4, 1.5, '2']) {
      await assert.rejects(() =>
        createOrderValidator.validate({
          bookIds: [1],
          paymentMethod: 'card',
          paymentInstallments,
        })
      )
    }
  })

  test('perfil privado não retorna dados nem executa consultas das relações', async ({
    assert,
  }) => {
    let conditions: unknown
    const query = mock.method(
      User,
      'query',
      () =>
        ({
          where(values: unknown) {
            conditions = values
            return { first: async () => null }
          },
        }) as ReturnType<typeof User.query>
    )
    try {
      const ctx = new HttpContextFactory().create()
      ctx.params = { id: '42' }
      await new ReadersController().show(ctx)
      assert.deepEqual(conditions, { id: 42, isPublic: true, isActive: true })
      assert.equal(ctx.response.getStatus(), 404)
      assert.deepEqual(ctx.response.getBody(), {
        code: 'READER_NOT_FOUND',
        message: 'Leitor não encontrado.',
      })
    } finally {
      query.mock.restore()
    }
  })
})
