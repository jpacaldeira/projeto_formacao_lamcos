import { randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import Author from '#models/author'
import User from '#models/user'
import drive from '@adonisjs/drive/services/main'
import db from '@adonisjs/lucid/services/db'
import testUtils from '@adonisjs/core/services/test_utils'

// URL ampla para permitir também requisições deliberadamente inválidas nos testes HTTP.
const baseUrl: string = '/api/v1/authors'
const password = 'SenhaAutores123!'
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6xR8AAAAASUVORK5CYII=',
  'base64'
)

async function createUser(role: User['role'] = 'editor', isActive = true) {
  return User.create({
    fullName: 'Pessoa de teste',
    email: `${randomUUID()}@livraria.test`,
    password,
    role,
    isActive,
  })
}

async function expectStatus(
  request: PromiseLike<{ assertStatus: (status: number) => void }>,
  status: number
) {
  const response = await request
  response.assertStatus(status)
}

function authorPayload(response: { body: () => unknown }) {
  return response.body() as {
    data: { id: number; name: string }
    warnings: { code: string; message: string }[]
  }
}

function authorPage(response: { body: () => unknown }) {
  return response.body() as { data: { id: number; name: string }[] }
}

test.group('Autores | API', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('exige autenticação', async ({ client }) => {
    await expectStatus(client.get(baseUrl), 401)
    await expectStatus(client.post(baseUrl).json({ name: 'Autor' }), 401)
  })

  test('leitores e atendimento não podem acessar o CRUD', async ({ client }) => {
    const author = await Author.create({ name: 'Autor protegido' })
    for (const role of ['reader', 'support'] as const) {
      const user = await createUser(role)
      await expectStatus(client.get(baseUrl).loginAs(user), 403)
      await expectStatus(client.get(`${baseUrl}/${author.id}`).loginAs(user), 403)
      await expectStatus(client.post(baseUrl).loginAs(user).json({ name: 'Outro' }), 403)
      await expectStatus(
        client.patch(`${baseUrl}/${author.id}`).loginAs(user).json({ bio: 'Teste' }),
        403
      )
      await expectStatus(client.delete(`${baseUrl}/${author.id}`).loginAs(user), 403)
      await expectStatus(client.post(`${baseUrl}/${author.id}/photo`).loginAs(user), 403)
      await expectStatus(client.delete(`${baseUrl}/${author.id}/photo`).loginAs(user), 403)
    }
  })

  test('conta inativa não acessa o catálogo nem recebe token no login', async ({ client }) => {
    const user = await createUser('editor', false)
    await expectStatus(client.get(baseUrl).loginAs(user), 403)
    const login = await client.post('/api/v1/auth/login').json({ email: user.email, password })
    login.assertStatus(403)
    login.assertBodyContains({ code: 'ACCOUNT_INACTIVE' })
  })

  test('login real retorna token capaz de acessar o catálogo', async ({ client, assert }) => {
    const user = await createUser('admin')
    const login = await client.post('/api/v1/auth/login').json({ email: user.email, password })
    login.assertStatus(200)
    assert.equal(login.body().data.user.role, 'admin')
    const token = login.body().data.token
    await expectStatus(client.get(baseUrl).header('Authorization', `Bearer ${token}`), 200)
  })

  test('autocadastro continua leitor, mesmo tentando enviar um perfil interno', async ({
    client,
    assert,
  }) => {
    const email = `${randomUUID()}@livraria.test`
    const payload = {
      fullName: 'Leitor novo',
      email,
      password,
      passwordConfirmation: password,
      role: 'admin',
    }
    const signup = await client.post('/api/v1/auth/signup').json(payload)
    signup.assertStatus(200)
    const user = await User.findByOrFail('email', email)
    assert.equal(user.role, 'reader')
  })

  test('editor cadastra autor, normaliza campos e registra auditoria', async ({
    client,
    assert,
  }) => {
    const user = await createUser()
    const response = await client.post(baseUrl).loginAs(user).json({
      name: '  Machado de Assis  ',
      nationality: ' Brasileira ',
      birthDate: '1839-06-21',
      photoPath: '../../arquivo-interno',
      userId: 999,
    })
    response.assertStatus(201)
    response.assertBodyContains({
      data: {
        name: 'Machado de Assis',
        nationality: 'Brasileira',
        birthDate: '1839-06-21',
        photoUrl: null,
      },
      warnings: [],
    })
    assert.notProperty(authorPayload(response).data, 'photoPath')
    const author = await Author.findOrFail(authorPayload(response).data.id)
    assert.isNull(author.photoPath)
    const audit = await db.from('audit_logs').where('entity_id', author.id).firstOrFail()
    assert.equal(audit.user_id, user.id)
    assert.equal(audit.action, 'create')
    assert.equal(audit.entity_type, 'authors')
    assert.isNull(audit.old_values)
    assert.equal(audit.new_values.name, author.name)
  })

  test('nome repetido gera alerta, sem impedir o cadastro', async ({ client, assert }) => {
    const user = await createUser()
    await Author.create({ name: 'Machado de Assis' })
    const response = await client.post(baseUrl).loginAs(user).json({ name: 'machado de assis' })
    response.assertStatus(201)
    assert.equal(authorPayload(response).warnings[0].code, 'POSSIBLE_DUPLICATE_AUTHOR')
    assert.lengthOf(await Author.all(), 2)
  })

  test('lista com busca, paginação e ordenação estável', async ({ client, assert }) => {
    const user = await createUser('admin')
    await Author.createMany([{ name: 'Zélia' }, { name: 'Machado' }, { name: 'Ana' }])
    const page = await client.get(baseUrl).loginAs(user).qs({ page: 1, perPage: 2 })
    page.assertStatus(200)
    assert.deepEqual(
      authorPage(page).data.map((author) => author.name),
      ['Ana', 'Machado']
    )
    page.assertBodyContains({ metadata: { total: 3, perPage: 2, currentPage: 1, lastPage: 2 } })
    const search = await client.get(baseUrl).loginAs(user).qs({ search: 'MACH', perPage: 10 })
    search.assertStatus(200)
    assert.lengthOf(authorPage(search).data, 1)
    assert.equal(authorPage(search).data[0].name, 'Machado')
    await Author.create({ name: 'Autor 100%' })
    const literal = await client.get(baseUrl).loginAs(user).qs({ search: '%' })
    assert.lengthOf(authorPage(literal).data, 1)
    assert.equal(authorPage(literal).data[0].name, 'Autor 100%')
  })

  test('rejeita entradas inválidas e não grava autor nem auditoria', async ({ client, assert }) => {
    const user = await createUser()
    for (const payload of [
      {},
      { name: '   ' },
      { name: 'a'.repeat(256) },
      { name: 'Autor', nationality: 'a'.repeat(101) },
      { name: 'Autor', birthDate: '2026-02-31' },
    ]) {
      const response = await client.post(baseUrl).loginAs(user).json(payload)
      response.assertStatus(422)
      response.assertBodyContains({ code: 'VALIDATION_ERROR' })
    }
    await expectStatus(client.get(baseUrl).loginAs(user).qs({ perPage: 101 }), 422)
    await expectStatus(client.get(baseUrl).loginAs(user).qs({ page: 0 }), 422)
    await expectStatus(client.get(`${baseUrl}/abc`).loginAs(user), 422)
    assert.isEmpty(await Author.all())
    assert.isEmpty(await db.from('audit_logs'))
  })

  test('consulta, altera parcialmente e preserva o histórico anterior', async ({
    client,
    assert,
  }) => {
    const user = await createUser()
    const author = await Author.create({
      name: 'Clarice',
      nationality: 'Brasileira',
      bio: 'Texto anterior',
    })
    await expectStatus(client.get(`${baseUrl}/${author.id}`).loginAs(user), 200)
    const update = await client.patch(`${baseUrl}/${author.id}`).loginAs(user).json({ bio: null })
    update.assertStatus(200)
    update.assertBodyContains({ data: { name: 'Clarice', nationality: 'Brasileira', bio: null } })
    const audit = await db.from('audit_logs').where('entity_id', author.id).firstOrFail()
    assert.equal(audit.action, 'update')
    assert.equal(audit.old_values.bio, 'Texto anterior')
    assert.isNull(audit.new_values.bio)
    await expectStatus(
      client.patch(`${baseUrl}/${author.id}`).loginAs(user).json({ name: null }),
      422
    )
    await expectStatus(client.patch(`${baseUrl}/${author.id}`).loginAs(user).json({}), 422)
  })

  test('retorna 404 para autor inexistente', async ({ client }) => {
    const user = await createUser()
    await expectStatus(client.get(`${baseUrl}/2147483647`).loginAs(user), 404)
    await expectStatus(
      client.patch(`${baseUrl}/2147483647`).loginAs(user).json({ name: 'Outro' }),
      404
    )
    await expectStatus(client.delete(`${baseUrl}/2147483647`).loginAs(user), 404)
  })

  test('exclui autor sem vínculos e registra os dados anteriores', async ({ client, assert }) => {
    const user = await createUser('admin')
    const author = await Author.create({ name: 'Autor removível' })
    await expectStatus(client.delete(`${baseUrl}/${author.id}`).loginAs(user), 204)
    assert.isNull(await Author.find(author.id))
    const audit = await db.from('audit_logs').where('entity_id', author.id).firstOrFail()
    assert.equal(audit.action, 'delete')
    assert.equal(audit.old_values.name, 'Autor removível')
    assert.isNull(audit.new_values)
  })

  test('FK bloqueia exclusão de autor vinculado a livros', async ({ client, assert }) => {
    const user = await createUser()
    const author = await Author.create({ name: 'Autor com livro' })
    // Fixture de FK: o módulo real de livros/pivô será implementado em outra etapa.
    for (const onDelete of ['RESTRICT', 'NO ACTION']) {
      await db.connection().schema.createTable('authors_books_test', (table) => {
        table
          .integer('author_id')
          .notNullable()
          .references('id')
          .inTable('authors')
          .onDelete(onDelete)
        table.integer('book_id').notNullable()
      })
      try {
        await db.table('authors_books_test').insert({ author_id: author.id, book_id: 1 })
        const response = await client.delete(`${baseUrl}/${author.id}`).loginAs(user)
        response.assertStatus(409)
        response.assertBodyContains({ code: 'AUTHOR_HAS_BOOKS' })
        assert.isNotNull(await Author.find(author.id))
        assert.isEmpty(await db.from('audit_logs'))
      } finally {
        await db.connection().schema.dropTable('authors_books_test')
      }
    }
  })

  test('falha na auditoria desfaz a criação do autor', async ({ client, assert }) => {
    const user = await createUser()
    await db.rawQuery(
      "ALTER TABLE audit_logs ADD CONSTRAINT authors_test_audit_failure CHECK (action <> 'create')"
    )
    try {
      await expectStatus(
        client.post(baseUrl).loginAs(user).json({ name: 'Não pode persistir' }),
        500
      )
      assert.isEmpty(await Author.all())
      assert.isEmpty(await db.from('audit_logs'))
    } finally {
      await db.rawQuery('ALTER TABLE audit_logs DROP CONSTRAINT authors_test_audit_failure')
    }
  })

  test('envia e remove foto, sem expor o caminho interno', async ({ client, assert }) => {
    using fakeDisk = drive.fake('authors')
    const user = await createUser()
    const author = await Author.create({ name: 'Autor com foto' })
    const upload = await client
      .post(`${baseUrl}/${author.id}/photo`)
      .loginAs(user)
      .file('photo', png, {
        filename: 'foto.png',
        contentType: 'image/png',
      })
    upload.assertStatus(200)
    assert.isString(upload.body().data.photoUrl)
    assert.notProperty(upload.body().data, 'photoPath')
    await author.refresh()
    const key = author.photoPath!
    fakeDisk.assertExists(key)
    await expectStatus(client.delete(`${baseUrl}/${author.id}/photo`).loginAs(user), 204)
    await author.refresh()
    assert.isNull(author.photoPath)
    fakeDisk.assertMissing(key)
    assert.lengthOf(await db.from('audit_logs').where('entity_id', author.id), 2)
  })

  test('substitui a foto e limpa o arquivo anterior; excluir autor limpa a foto atual', async ({
    client,
  }) => {
    using fakeDisk = drive.fake('authors')
    const user = await createUser()
    const author = await Author.create({ name: 'Autor troca foto' })
    await expectStatus(
      client
        .post(`${baseUrl}/${author.id}/photo`)
        .loginAs(user)
        .file('photo', png, { filename: 'a.png' }),
      200
    )
    await author.refresh()
    const oldKey = author.photoPath!
    await expectStatus(
      client
        .post(`${baseUrl}/${author.id}/photo`)
        .loginAs(user)
        .file('photo', png, { filename: 'b.png' }),
      200
    )
    await author.refresh()
    const currentKey = author.photoPath!
    fakeDisk.assertMissing(oldKey)
    fakeDisk.assertExists(currentKey)
    await expectStatus(client.delete(`${baseUrl}/${author.id}`).loginAs(user), 204)
    fakeDisk.assertMissing(currentKey)
  })

  test('foto enviada fica disponível pela URL pública do disco de autores', async ({
    client,
    assert,
  }) => {
    const user = await createUser()
    const author = await Author.create({ name: 'Autor com foto pública' })
    const disk = drive.use('authors')
    let key: string | null = null
    try {
      const upload = await client
        .post(`${baseUrl}/${author.id}/photo`)
        .loginAs(user)
        .file('photo', png, { filename: 'publica.png', contentType: 'image/png' })
      await author.refresh()
      key = author.photoPath
      upload.assertStatus(200)
      const photoUrl: string = upload.body().data.photoUrl
      const image = await client.get(photoUrl)
      image.assertStatus(200)
      image.assertHeader('content-type', 'image/png')
      image.assertHeader('content-length', String(png.length))
      await expectStatus(client.delete(`${baseUrl}/${author.id}/photo`).loginAs(user), 204)
      assert.isFalse(await disk.exists(key!))
    } finally {
      if (key && (await disk.exists(key))) await disk.delete(key)
    }
  })

  test('falha na auditoria da foto preserva a foto anterior e limpa o upload novo', async ({
    client,
    assert,
  }) => {
    using fakeDisk = drive.fake('authors')
    const user = await createUser()
    const author = await Author.create({ name: 'Autor preserva foto' })
    await expectStatus(
      client
        .post(`${baseUrl}/${author.id}/photo`)
        .loginAs(user)
        .file('photo', png, { filename: 'anterior.png' }),
      200
    )
    await author.refresh()
    const originalKey = author.photoPath!
    await db.rawQuery(
      "ALTER TABLE audit_logs ADD CONSTRAINT authors_test_photo_failure CHECK (action <> 'update') NOT VALID"
    )
    try {
      await expectStatus(
        client
          .post(`${baseUrl}/${author.id}/photo`)
          .loginAs(user)
          .file('photo', png, { filename: 'nova.png' }),
        500
      )
      await author.refresh()
      assert.equal(author.photoPath, originalKey)
      fakeDisk.assertExists(originalKey)
      const files = await fakeDisk.listAll()
      assert.lengthOf([...files.objects], 1)
      assert.lengthOf(await db.from('audit_logs').where('entity_id', author.id), 1)
    } finally {
      await db.rawQuery('ALTER TABLE audit_logs DROP CONSTRAINT authors_test_photo_failure')
    }
  })

  test('rejeita foto ausente, falsa ou maior que 2 MB', async ({ client, assert }) => {
    using fakeDisk = drive.fake('authors')
    const user = await createUser()
    const author = await Author.create({ name: 'Autor sem foto' })
    await expectStatus(client.post(`${baseUrl}/${author.id}/photo`).loginAs(user), 422)
    await expectStatus(
      client
        .post(`${baseUrl}/${author.id}/photo`)
        .loginAs(user)
        .file('photo', Buffer.from('imagem falsa'), {
          filename: 'foto.jpg',
          contentType: 'image/jpeg',
        }),
      422
    )
    await expectStatus(
      client
        .post(`${baseUrl}/${author.id}/photo`)
        .loginAs(user)
        .file('photo', Buffer.concat([png, Buffer.alloc(2 * 1024 * 1024)]), {
          filename: 'grande.png',
          contentType: 'image/png',
        }),
      422
    )
    await author.refresh()
    assert.isNull(author.photoPath)
    assert.isEmpty(await db.from('audit_logs'))
    const files = await fakeDisk.listAll()
    assert.lengthOf([...files.objects], 0)
  })
})
