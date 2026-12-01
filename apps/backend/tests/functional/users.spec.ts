import { randomUUID } from 'node:crypto'
import { Readable } from 'node:stream'
import { mock } from 'node:test'
import { test } from '@japa/runner'
import User from '#models/user'
import Order from '#models/order'
import Book from '#models/book'
import License from '#models/license'
import db from '@adonisjs/lucid/services/db'
import drive from '@adonisjs/drive/services/main'
import { truncateDatabase } from '../helpers/database.js'

const base: string = '/api/v1/users'
const password = 'SenhaUsuarios123!'
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6xR8AAAAASUVORK5CYII=',
  'base64'
)
function input() {
  return {
    fullName: 'Pessoa nova',
    email: `${randomUUID()}@livraria.test`,
    password,
    passwordConfirmation: password,
  }
}
async function user(role: User['role'] = 'reader') {
  const data = input()
  return User.create({ fullName: data.fullName, email: data.email, password, role, isActive: true })
}
async function token(owner: User) {
  const access = await User.accessTokens.create(owner)
  return access.value!.release()
}

async function expectStatus(
  request: PromiseLike<{ assertStatus: (status: number) => void }>,
  status: number
) {
  const response = await request
  response.assertStatus(status)
}
function userPayload(response: { body: () => unknown }) {
  return (response.body() as { data: { id: number } }).data
}
function userPage(response: { body: () => unknown }) {
  return (response.body() as { data: { id: number }[] }).data
}

test.group('Usuários | gestão e conta própria', (group) => {
  group.each.setup(() => truncateDatabase())

  test('exige nome e normaliza o e-mail do cadastro até o login e a edição', async ({ client, assert }) => {
    const data = input()
    for (const fullName of [null, '   ']) {
      await expectStatus(client.post('/api/v1/auth/signup').unsafeJson({ ...data, fullName }), 422)
    }
    const created = await client.post('/api/v1/auth/signup').json({
      ...data,
      fullName: '  Pessoa nova  ',
      email: data.email.toUpperCase(),
    })
    created.assertStatus(200)
    created.assertBodyContains({ data: { user: { fullName: 'Pessoa nova', email: data.email } } })
    await expectStatus(client.post('/api/v1/auth/signup').json(data), 422)
    await expectStatus(client.post('/api/v1/auth/login').json({
      email: data.email.toUpperCase(), password,
    }), 200)

    const owner = await User.findByOrFail('email', data.email)
    const admin = await user('admin')
    const managed = input()
    const result = await client.post(base).loginAs(admin).json({ ...managed, email: managed.email.toUpperCase() })
    result.assertStatus(201)
    result.assertBodyContains({ data: { email: managed.email } })
    await expectStatus(client.patch(base + '/' + owner.id).loginAs(admin).json({
      email: managed.email.toUpperCase(),
    }), 422)
    const next = input().email
    const changed = await client.patch('/api/v1/account/profile').loginAs(owner).json({
      email: next.toUpperCase(), currentPassword: password,
    })
    changed.assertStatus(200)
    assert.equal((await owner.refresh()).email, next)
  })

  test('exige autenticação e somente admin gerencia contas', async ({ client }) => {
    await expectStatus(client.get(base), 401)
    const target = await user()
    for (const role of ['reader', 'editor', 'support'] as const) {
      const actor = await user(role)
      await expectStatus(client.get(base).loginAs(actor), 403)
      await expectStatus(client.get(`${base}/${target.id}`).loginAs(actor), 403)
      await expectStatus(client.post(base).loginAs(actor).json(input()), 403)
      await expectStatus(
        client.patch(`${base}/${target.id}`).loginAs(actor).json({ role: 'admin' }),
        403
      )
      await expectStatus(client.delete(`${base}/${target.id}`).loginAs(actor), 403)
    }
  })

  test('admin cadastra os quatro perfis sem vazar senha ou emitir token', async ({
    client,
    assert,
  }) => {
    const admin = await user('admin')
    for (const role of ['admin', 'editor', 'support', 'reader'] as const) {
      const payload = { ...input(), role, avatarPath: '../../nao-permitido' }
      const created = await client.post(base).loginAs(admin).json(payload)
      created.assertStatus(201)
      created.assertBodyContains({ data: { role, isActive: true, avatarUrl: null } })
      assert.notProperty(userPayload(created), 'password')
      assert.notProperty(userPayload(created), 'avatarPath')
      assert.notProperty(userPayload(created), 'token')
      const saved = await User.findOrFail(userPayload(created).id)
      assert.isTrue(await saved.verifyPassword(password))
      const audit = await db
        .from('audit_logs')
        .where({ entity_type: 'users', entity_id: saved.id })
        .firstOrFail()
      assert.equal(audit.user_id, admin.id)
      assert.notProperty(audit.new_values, 'password')
      assert.isEmpty(await db.from('auth_access_tokens').where('tokenable_id', saved.id))
    }
  })

  test('lista, filtra e consulta sem dar dados de gestão a leitores', async ({
    client,
    assert,
  }) => {
    const admin = await user('admin')
    const target = await user('support')
    const response = await client
      .get(base)
      .loginAs(admin)
      .qs({ role: 'support', search: target.email, perPage: 1 })
    response.assertStatus(200)
    assert.lengthOf(userPage(response), 1)
    assert.equal(userPage(response)[0].id, target.id)
    await expectStatus(client.get(`${base}/${target.id}`).loginAs(admin), 200)
    await expectStatus(client.get(`${base}/2147483647`).loginAs(admin), 404)
    await expectStatus(client.get(`${base}/abc`).loginAs(admin), 422)
    await expectStatus(client.get(base).loginAs(admin).qs({ perPage: 101 }), 422)
  })

  test('inativa e reativa preservando pedidos/licenças sem reviver tokens', async ({
    client,
    assert,
  }) => {
    const admin = await user('admin')
    const target = await user()
    const access = await token(target)
    const book = await Book.create({
      title: 'Histórico',
      synopsis: 'Teste',
      language: 'pt',
      pageCount: 1,
      publicationYear: 2020,
      publisher: 'Teste',
      price: '0.00',
      status: 'draft',
    })
    const order = await Order.create({
      orderNumber: randomUUID().slice(0, 24),
      userId: target.id,
      status: 'pending',
      paymentMethod: 'pix',
      totalAmount: '0.00',
      refundReason: null,
    })
    const license = await License.create({
      userId: target.id,
      bookId: book.id,
      origin: 'courtesy',
      orderId: null,
      status: 'active',
      grantedAt: book.createdAt,
      revokedAt: null,
      accessVersion: 1,
    })
    await expectStatus(client.delete(`${base}/${target.id}`).loginAs(admin), 204)
    await target.refresh()
    assert.isFalse(target.isActive)
    assert.isNotNull(await Order.find(order.id))
    assert.isNotNull(await License.find(license.id))
    await expectStatus(
      client.get('/api/v1/account/profile').header('Authorization', `Bearer ${access}`),
      401
    )
    await expectStatus(
      client.patch(`${base}/${target.id}`).loginAs(admin).json({ isActive: true }),
      200
    )
    await expectStatus(
      client.get('/api/v1/account/profile').header('Authorization', `Bearer ${access}`),
      401
    )
  })

  test('impede mudança do próprio papel ou auto-inativação administrativa', async ({
    client,
    assert,
  }) => {
    const admin = await user('admin')
    for (const patch of [{ role: 'reader' }, { isActive: false }]) {
      await expectStatus(client.patch(`${base}/${admin.id}`).loginAs(admin).json(patch), 409)
    }
    await expectStatus(client.delete(`${base}/${admin.id}`).loginAs(admin), 409)
    await admin.refresh()
    assert.equal(admin.role, 'admin')
    assert.isTrue(admin.isActive)
  })

  test('dois admins concorrentes não removem todo acesso administrativo', async ({
    client,
    assert,
  }) => {
    const first = await user('admin')
    const second = await user('admin')
    const responses = await Promise.all([
      client.patch(`${base}/${second.id}`).loginAs(first).json({ role: 'reader' }),
      client.patch(`${base}/${first.id}`).loginAs(second).json({ role: 'reader' }),
    ])
    assert.deepEqual(responses.map((response) => response.status()).sort(), [200, 403])
    const remaining = await User.query().where({ role: 'admin', isActive: true })
    assert.lengthOf(remaining, 1)
  })

  test('conta própria altera nome mas não papel/status; e-mail exige senha atual', async ({
    client,
    assert,
  }) => {
    const owner = await user()
    const payload = { fullName: 'Nome próprio', role: 'admin', isActive: false }
    const changed = await client.patch('/api/v1/account/profile').loginAs(owner).json(payload)
    changed.assertStatus(200)
    changed.assertBodyContains({
      data: { fullName: 'Nome próprio', role: 'reader', isActive: true },
    })
    const email = `${randomUUID()}@livraria.test`
    await expectStatus(client.patch('/api/v1/account/profile').loginAs(owner).json({ email }), 422)
    await expectStatus(
      client
        .patch('/api/v1/account/profile')
        .loginAs(owner)
        .json({ email, currentPassword: 'errada' }),
      422
    )
    await expectStatus(
      client
        .patch('/api/v1/account/profile')
        .loginAs(owner)
        .json({ email, currentPassword: password }),
      200
    )
    await owner.refresh()
    assert.equal(owner.email, email)
    await expectStatus(client.patch('/api/v1/account/profile').loginAs(owner).json({}), 422)
  })

  test('troca de senha exige a atual, revoga tokens e não registra credenciais', async ({
    client,
    assert,
  }) => {
    const owner = await user()
    const access = await token(owner)
    const next = 'SenhaNovaUsuarios123!'
    await expectStatus(
      client
        .post('/api/v1/account/password')
        .header('Authorization', `Bearer ${access}`)
        .json({ currentPassword: 'errada', password: next, passwordConfirmation: next }),
      422
    )
    await expectStatus(
      client
        .post('/api/v1/account/password')
        .header('Authorization', `Bearer ${access}`)
        .json({ currentPassword: password, password: next, passwordConfirmation: next }),
      204
    )
    await owner.refresh()
    assert.isTrue(await owner.verifyPassword(next))
    assert.isFalse(await owner.verifyPassword(password))
    await expectStatus(
      client.get('/api/v1/account/profile').header('Authorization', `Bearer ${access}`),
      401
    )
    for (const audit of await db
      .from('audit_logs')
      .where({ entity_type: 'users', entity_id: owner.id })) {
      for (const values of [audit.old_values, audit.new_values]) {
        if (values) {
          assert.notProperty(values, 'password')
          assert.notProperty(values, 'currentPassword')
        }
      }
    }
  })

  test('unicidade e validação não deixam alteração parcial', async ({ client, assert }) => {
    const admin = await user('admin')
    const target = await user()
    await expectStatus(
      client
        .post(base)
        .loginAs(admin)
        .json({ ...input(), email: target.email }),
      422
    )
    await expectStatus(
      client
        .post(base)
        .loginAs(admin)
        .json({ ...input(), fullName: 'a'.repeat(256) }),
      422
    )
    await expectStatus(
      client.patch(`${base}/${target.id}`).loginAs(admin).json({ email: admin.email }),
      422
    )
    await expectStatus(client.patch(`${base}/${target.id}`).loginAs(admin).json({}), 422)
    await target.refresh()
    assert.notEqual(target.email, admin.email)
  })

  test('falha da auditoria reverte criação, papel e revogação de token', async ({
    client,
    assert,
  }) => {
    const admin = await user('admin')
    const target = await user()
    const access = await token(target)
    const data = input()
    await db.rawQuery(
      "ALTER TABLE audit_logs ADD CONSTRAINT users_test_audit_failure CHECK (entity_type <> 'users') NOT VALID"
    )
    try {
      await expectStatus(client.post(base).loginAs(admin).json(data), 500)
      assert.isNull(await User.findBy('email', data.email))
      await expectStatus(
        client.patch(`${base}/${target.id}`).loginAs(admin).json({ role: 'support' }),
        500
      )
      await target.refresh()
      assert.equal(target.role, 'reader')
      await expectStatus(
        client.get('/api/v1/account/profile').header('Authorization', `Bearer ${access}`),
        200
      )
    } finally {
      await db.rawQuery('ALTER TABLE audit_logs DROP CONSTRAINT users_test_audit_failure')
    }
  })

  test('avatar privado permite dono/admin, substitui e limpa arquivos', async ({
    client,
    assert,
  }) => {
    const owner = await user()
    const admin = await user('admin')
    const other = await user('editor')
    const keys: string[] = []
    try {
      const created = await client
        .post(`${base}/${owner.id}/avatar`)
        .loginAs(owner)
        .file('avatar', png, { filename: 'foto.png' })
      created.assertStatus(200)
      await owner.refresh()
      keys.push(owner.avatarPath!)
      assert.notProperty(userPayload(created), 'avatarPath')
      assert.equal(
        (created.body() as { data: { avatarUrl: string } }).data.avatarUrl,
        `${base}/${owner.id}/avatar`
      )
      await expectStatus(
        client
          .get((created.body() as { data: { avatarUrl: string } }).data.avatarUrl)
          .loginAs(owner),
        200
      )
      const image = await client
        .get((created.body() as { data: { avatarUrl: string } }).data.avatarUrl)
        .loginAs(admin)
      image.assertStatus(200)
      image.assertHeader('content-type', 'image/png')
      image.assertHeader('cache-control', 'private, no-store')
      await expectStatus(
        client
          .get((created.body() as { data: { avatarUrl: string } }).data.avatarUrl)
          .loginAs(other),
        404
      )
      await expectStatus(client.get(`/uploads/avatars/${keys[0]}`), 404)
      await expectStatus(
        client
          .post(`${base}/${owner.id}/avatar`)
          .loginAs(other)
          .file('avatar', png, { filename: 'foto.png' }),
        404
      )
      await expectStatus(
        client
          .post(`${base}/${owner.id}/avatar`)
          .loginAs(admin)
          .file('avatar', png, { filename: 'nova.png' }),
        200
      )
      await owner.refresh()
      keys.push(owner.avatarPath!)
      assert.isFalse(await drive.use('avatars').exists(keys[0]))
      await expectStatus(client.delete(`${base}/${owner.id}/avatar`).loginAs(owner), 204)
      assert.isFalse(await drive.use('avatars').exists(keys[1]))
      await expectStatus(client.get(`${base}/${owner.id}/avatar`).loginAs(owner), 404)
    } finally {
      for (const key of keys) await drive.use('avatars').delete(key)
    }
  })

  test('mudança de papel revoga tokens e não aceita senha/chave de arquivo no PATCH', async ({
    client,
    assert,
  }) => {
    const admin = await user('admin')
    const target = await user()
    const access = await token(target)
    const payload = {
      role: 'support',
      fullName: 'Atendimento',
      password: 'nao-permitida',
      avatarPath: '../../interno',
    }
    await expectStatus(client.patch(`${base}/${target.id}`).loginAs(admin).json(payload), 200)
    await target.refresh()
    assert.equal(target.role, 'support')
    assert.isTrue(await target.verifyPassword(password))
    assert.isNull(target.avatarPath)
    await expectStatus(
      client.get('/api/v1/account/profile').header('Authorization', `Bearer ${access}`),
      401
    )
  })

  test('erro de leitura do avatar retorna JSON com status 500', async ({ client }) => {
    using disk = drive.fake('avatars')
    const owner = await user()
    const url = `${base}/${owner.id}/avatar`
    await disk.put('foto.png', png)
    await owner.merge({ avatarPath: 'foto.png' }).save()

    const failingStream = mock.method(disk, 'getStream', async () => {
      return new Readable({
        read() {
          this.destroy(new Error('falha interna do armazenamento'))
        },
      })
    })
    try {
      const response = await client.get(url).loginAs(owner)
      response.assertStatus(500)
      response.assertBodyContains({
        code: 'INTERNAL_ERROR',
        message: 'Não foi possível concluir a solicitação.',
      })
    } finally {
      failingStream.mock.restore()
    }
  })

  test('falha na auditoria do avatar preserva o anterior e limpa o novo', async ({
    client,
    assert,
  }) => {
    using fake = drive.fake('avatars')
    const owner = await user()
    const url = `${base}/${owner.id}/avatar`
    await expectStatus(
      client.post(url).loginAs(owner).file('avatar', png, { filename: 'original.png' }),
      200
    )
    await owner.refresh()
    const original = owner.avatarPath!
    await db.rawQuery(
      "ALTER TABLE audit_logs ADD CONSTRAINT users_avatar_audit_failure CHECK (entity_type <> 'users') NOT VALID"
    )
    try {
      await expectStatus(
        client.post(url).loginAs(owner).file('avatar', png, { filename: 'nova.png' }),
        500
      )
      await owner.refresh()
      assert.equal(owner.avatarPath, original)
      fake.assertExists(original)
      const files = await fake.listAll()
      assert.lengthOf([...files.objects], 1)
      for (const audit of await db.from('audit_logs').where('entity_type', 'users')) {
        assert.notProperty(audit.new_values, 'avatarPath')
        assert.notProperty(audit.new_values, 'password')
      }
    } finally {
      await db.rawQuery('ALTER TABLE audit_logs DROP CONSTRAINT users_avatar_audit_failure')
    }
  })

  test('login pendente não emite token após inativação concorrente', async ({ client, assert }) => {
    const admin = await user('admin')
    const target = await user()
    let ready!: () => void
    let release!: () => void
    const verified = new Promise<void>((resolve) => {
      ready = resolve
    })
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const original = User.verifyCredentials.bind(User)
    const paused = mock.method(
      User,
      'verifyCredentials',
      async (email: string, supplied: string) => {
        const found = await original(email, supplied)
        ready()
        await gate
        return found
      }
    )
    const login = client
      .post('/api/v1/auth/login')
      .json({ email: target.email, password })
      .then((response) => response)
    try {
      await verified
      await expectStatus(client.delete(`${base}/${target.id}`).loginAs(admin), 204)
      release()
      await expectStatus(login, 403)
      assert.isEmpty(await db.from('auth_access_tokens').where('tokenable_id', target.id))
    } finally {
      release()
      await login
      paused.mock.restore()
    }
  })

  test('logins concorrentes funcionam com uma única conexão no pool', async ({
    client,
    assert,
  }) => {
    const first = await user()
    const second = await user()
    const name = db.primaryConnectionName
    const original = db.getRawConnection(name)!.config
    db.manager.patch(name, { ...original, pool: { min: 0, max: 1, acquireTimeoutMillis: 1500 } })
    try {
      const responses = await Promise.all(
        [first, second].map((owner) =>
          client.post('/api/v1/auth/login').json({ email: owner.email, password })
        )
      )
      assert.deepEqual(
        responses.map((response) => response.status()),
        [200, 200]
      )
      assert.lengthOf(await db.from('auth_access_tokens'), 2)
    } finally {
      await db.manager.close(name)
      db.manager.patch(name, original)
    }
  })

  test('avatar rejeita ausência, conteúdo falso e tamanho acima de 2 MB', async ({ client }) => {
    const owner = await user()
    const url = `${base}/${owner.id}/avatar`
    await expectStatus(client.post(url).loginAs(owner), 422)
    await expectStatus(
      client
        .post(url)
        .loginAs(owner)
        .file('avatar', Buffer.from('falsa'), { filename: 'foto.png' }),
      422
    )
    await expectStatus(
      client
        .post(url)
        .loginAs(owner)
        .file('avatar', Buffer.concat([png, Buffer.alloc(2 * 1024 * 1024)]), {
          filename: 'grande.png',
        }),
      422
    )
  })
})
