import { randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import User from '#models/user'
import { truncateDatabase } from '../helpers/database.js'

const password = 'SenhaIntegridade123!'

test.group('Integridade | cadastro', (group) => {
  group.each.setup(() => truncateDatabase())

  test('nome maior que a coluna retorna validação sem criar conta', async ({ client, assert }) => {
    const response = await client.post('/api/v1/auth/signup').json({
      fullName: 'a'.repeat(256),
      email: `${randomUUID()}@livraria.test`,
      password,
      passwordConfirmation: password,
    })
    response.assertStatus(422)
    response.assertBodyContains({ code: 'VALIDATION_ERROR' })
    assert.isEmpty(await User.all())
  })

  test('cadastro devolve os defaults reais e ignora perfil e status enviados', async ({
    client,
    assert,
  }) => {
    const payload = {
      fullName: 'a'.repeat(255),
      email: `${randomUUID()}@livraria.test`,
      password,
      passwordConfirmation: password,
      role: 'admin',
      isActive: false,
    }
    const signup = await client.post('/api/v1/auth/signup').json(payload)
    signup.assertStatus(200)
    signup.assertBodyContains({ data: { user: { role: 'reader', isActive: true } } })
    const profile = await client
      .get('/api/v1/account/profile')
      .header('Authorization', `Bearer ${signup.body().data.token}`)
    profile.assertStatus(200)
    assert.equal(profile.body().data.role, signup.body().data.user.role)
    assert.equal(profile.body().data.isActive, signup.body().data.user.isActive)
  })
})
