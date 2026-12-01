import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import { test } from '@japa/runner'
import { truncateDatabase } from '../helpers/database.js'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import Book from '#models/book'
import License from '#models/license'

type Progress = {
  id: number
  userId: number
  bookId: number
  position: string
  percentage: number
  lastDevice: string
  updatedAt: string
}
const url = (bookId: number | string): string => `/api/v1/library/${bookId}/progress`
const input = { position: '12', percentage: 40.25, lastDevice: 'web' }
function payload(response: { body(): unknown }) {
  return (response.body() as { data: Progress | null }).data
}
async function expectStatus(
  request: PromiseLike<{ assertStatus(status: number): void }>,
  status: number
) {
  const response = await request
  response.assertStatus(status)
}
async function user(role: User['role'] = 'reader', isActive = true) {
  return User.create({
    fullName: 'Leitor de teste',
    email: `${randomUUID()}@livraria.test`,
    password: 'SenhaTeste123!',
    role,
    isActive,
  })
}
async function book() {
  return Book.create({
    title: `Livro ${randomUUID()}`,
    synopsis: 'Sinopse de teste',
    publisher: 'Editora',
    publicationYear: 2026,
    pageCount: 30,
    language: 'pt-BR',
    price: '20.00',
    status: 'published',
    format: 'pdf',
  })
}
async function grant(reader: User, title: Book) {
  return License.create({
    userId: reader.id,
    bookId: title.id,
    origin: 'courtesy',
    orderId: null,
    status: 'active',
    grantedAt: DateTime.utc(),
    revokedAt: null,
    accessVersion: 1,
  })
}

test.group('Progresso de leitura | API', (group) => {
  group.each.setup(() => truncateDatabase())

  test('exige autenticação, conta ativa e parâmetros válidos', async ({ client }) => {
    const title = await book()
    await expectStatus(client.get(url(title.id)), 401)
    await expectStatus(client.put(url(title.id)).json(input), 401)
    const inactive = await user('reader', false)
    await grant(inactive, title)
    await expectStatus(client.get(url(title.id)).loginAs(inactive), 403)
    await expectStatus(client.put(url(title.id)).loginAs(inactive).json(input), 403)
    const reader = await user()
    for (const id of ['0', '-1', 'abc', '1.5', '2147483648']) {
      await expectStatus(client.get(url(id)).loginAs(reader), 422)
      await expectStatus(client.put(url(id)).loginAs(reader).json(input), 422)
    }
  })

  test('consulta vazio, salva e atualiza o mesmo registro inclusive ao voltar na leitura', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    await grant(reader, title)
    const empty = await client.get(url(title.id)).loginAs(reader)
    empty.assertStatus(200)
    assert.isNull(payload(empty))
    const created = await client.put(url(title.id)).loginAs(reader).json(input)
    created.assertStatus(200)
    const first = payload(created)!
    assert.equal(first.userId, reader.id)
    assert.equal(first.bookId, title.id)
    assert.equal(first.percentage, 40.25)
    assert.isTrue(DateTime.fromISO(first.updatedAt).isValid)
    const changed = await client.put(url(title.id)).loginAs(reader).json({
      position: '  3  ',
      percentage: 10,
      lastDevice: '  mobile  ',
      updatedAt: '2999-01-01',
    })
    changed.assertStatus(200)
    const second = payload(changed)!
    assert.equal(second.id, first.id)
    assert.equal(second.position, '3')
    assert.equal(second.lastDevice, 'mobile')
    assert.equal(second.percentage, 10)
    assert.isBelow(DateTime.fromISO(second.updatedAt).year, 2999)
    const read = await client.get(url(title.id)).loginAs(reader)
    read.assertStatus(200)
    assert.deepEqual(payload(read), second)
    assert.lengthOf(await db.from('reading_progress'), 1)
  })

  test('dono vem do token; ninguém consulta ou altera progresso alheio', async ({
    client,
    assert,
  }) => {
    const alice = await user()
    const bob = await user()
    const admin = await user('admin')
    const title = await book()
    const otherBook = await book()
    await grant(alice, title)
    const saved = await client.put(url(title.id)).loginAs(alice).json(input)
    saved.assertStatus(200)
    for (const actor of [bob, admin]) {
      await expectStatus(client.get(url(title.id)).loginAs(actor).qs({ userId: alice.id }), 404)
      await expectStatus(
        client
          .put(url(title.id))
          .loginAs(actor)
          .json({ ...input, userId: alice.id }),
        404
      )
    }
    await expectStatus(client.get(url(otherBook.id)).loginAs(alice), 404)
    await expectStatus(client.get(url(2147483647)).loginAs(alice), 404)
    await grant(bob, title)
    const empty = await client.get(url(title.id)).loginAs(bob).qs({ userId: alice.id })
    empty.assertStatus(200)
    assert.isNull(payload(empty))
    const own = await client
      .put(url(title.id))
      .loginAs(bob)
      .json({
        ...input,
        position: '5',
        userId: alice.id,
        bookId: otherBook.id,
        id: payload(saved)!.id,
      })
    own.assertStatus(200)
    assert.equal(payload(own)!.userId, bob.id)
    assert.equal(payload(own)!.bookId, title.id)
    const untouched = await client.get(url(title.id)).loginAs(alice)
    assert.deepEqual(payload(untouched), payload(saved))
    assert.lengthOf(await db.from('reading_progress'), 2)
  })

  test('valida corpo completo e limites sem modificar o progresso anterior', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    await grant(reader, title)
    const saved = await client.put(url(title.id)).loginAs(reader).json(input)
    saved.assertStatus(200)
    const invalid: object[] = [
      {},
      { position: '1', percentage: 1 },
      ...[-0.01, 100.01, 1.234, '50', null, true].map((percentage) => ({ ...input, percentage })),
      ...['', '  ', 'x'.repeat(2049), 12, null].map((position) => ({ ...input, position })),
      ...['', '  ', 'x'.repeat(51), null].map((lastDevice) => ({ ...input, lastDevice })),
    ]
    for (const body of invalid) {
      await expectStatus(client.put(url(title.id)).loginAs(reader).json(body), 422)
    }
    const read = await client.get(url(title.id)).loginAs(reader)
    assert.deepEqual(payload(read), payload(saved))
  })

  test('rejeita posições incompatíveis com o formato do livro', async ({ client }) => {
    const reader = await user()
    const title = await book()
    await grant(reader, title)
    const send = (position: string) => client.put(url(title.id)).loginAs(reader).json({ ...input, position })
    const cfi = 'epubcfi(/6/2[chapter1]!/4/2/1:0)'
    for (const position of ['pagina doze', 'page:0', 'page:3.5', 'page:9007199254740992', cfi]) {
      await expectStatus(send(position), 422)
    }
    await expectStatus(send('page:12'), 200)
    await expectStatus(send('12'), 200)
    title.format = 'epub'
    await title.save()
    for (const position of ['12', 'page:12', 'epubcfi(lixo)', 'epubcfi(/6/2[id!/4/2)']) {
      await expectStatus(send(position), 422)
    }
    await expectStatus(send(cfi), 200)
    await expectStatus(send('epubcfi(/6/2[cap^]1]!/4/2/1:3)'), 200)
  })

  test('aceita extremos e localização EPUB; licença mantém acesso sem arquivo e com exclusão lógica', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    await grant(reader, title)
    for (const status of ['unavailable', 'published'] as const) {
      title.merge({ format: 'epub', status, deletedAt: status === 'published' ? DateTime.utc() : null })
      await title.save()
      const response = await client
        .put(url(title.id))
        .loginAs(reader)
        .json({
          position: 'epubcfi(/6/2[chapter1]!/4/2/1:0)',
          percentage: status === 'unavailable' ? 0 : 100,
          lastDevice: 'x'.repeat(50),
        })
      response.assertStatus(200)
      assert.equal(payload(response)!.percentage, status === 'unavailable' ? 0 : 100)
      await expectStatus(client.get(url(title.id)).loginAs(reader), 200)
    }
    await title.refresh()
    assert.isNull(title.ebookPath)
  })

  test('revogação bloqueia leitura e escrita; reativação recupera o progresso', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    const license = await grant(reader, title)
    const saved = await client.put(url(title.id)).loginAs(reader).json(input)
    saved.assertStatus(200)
    license.merge({ status: 'revoked', revokedAt: DateTime.utc(), accessVersion: 2 })
    await license.save()
    await expectStatus(client.get(url(title.id)).loginAs(reader), 404)
    await expectStatus(
      client
        .put(url(title.id))
        .loginAs(reader)
        .json({ ...input, percentage: 99 }),
      404
    )
    license.merge({ status: 'active', revokedAt: null, accessVersion: 3 })
    await license.save()
    const restored = await client.get(url(title.id)).loginAs(reader)
    restored.assertStatus(200)
    assert.deepEqual(payload(restored), payload(saved))
  })

  test('perfis internos também precisam de licença própria e não recebem acesso global', async ({
    client,
  }) => {
    const title = await book()
    for (const role of ['admin', 'editor', 'support'] as const) {
      const actor = await user(role)
      await expectStatus(client.put(url(title.id)).loginAs(actor).json(input), 404)
      await grant(actor, title)
      await expectStatus(client.put(url(title.id)).loginAs(actor).json(input), 200)
      await expectStatus(client.get(url(title.id)).loginAs(actor), 200)
    }
  })

  test('salvamentos iniciais concorrentes não duplicam nem misturam campos', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    await grant(reader, title)
    const responses = await Promise.all(
      [0, 1, 2, 3, 4, 5].map((index) =>
        client
          .put(url(title.id))
          .loginAs(reader)
          .json({
            position: String(index + 1),
            percentage: index + 1,
            lastDevice: `device-${index + 1}`,
          })
      )
    )
    responses.forEach((response) => response.assertStatus(200))
    assert.lengthOf(await db.from('reading_progress'), 1)
    const read = await client.get(url(title.id)).loginAs(reader)
    const final = payload(read)!
    assert.equal(final.position, String(final.percentage))
    assert.equal(final.lastDevice, `device-${final.percentage}`)
    assert.include(
      responses.map((response) => payload(response)!.updatedAt),
      final.updatedAt
    )
  })

  test('aguarda revogação concorrente e recusa gravar após ela confirmar', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    const license = await grant(reader, title)
    const held = await db.transaction()
    await held.rawQuery('SELECT id FROM users WHERE id = ? FOR NO KEY UPDATE', [reader.id])
    await held.from('licenses').where('id', license.id).update({
      status: 'revoked',
      revoked_at: new Date(),
      access_version: 2,
    })
    const writing = client
      .put(url(title.id))
      .loginAs(reader)
      .json(input)
      .then((response) => response)
    try {
      let waiting = false
      for (let attempt = 0; attempt < 80 && !waiting; attempt++) {
        const result = await db.rawQuery(
          "SELECT EXISTS (SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock' AND (query LIKE '%FROM users%' OR query LIKE '%licenses%')) AS waiting"
        )
        waiting = result.rows[0].waiting
        if (!waiting) await new Promise((resolve) => setTimeout(resolve, 25))
      }
      assert.isTrue(waiting, 'salvamento deve aguardar a revogação em andamento')
      await held.commit()
      await expectStatus(writing, 404)
      assert.isEmpty(await db.from('reading_progress'))
    } finally {
      if (!held.isCompleted) await held.rollback()
      await writing
    }
  })

  test('banco também garante faixa do percentual, unicidade e integridade das referências', async ({
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    const row = {
      user_id: reader.id,
      book_id: title.id,
      position: '1',
      percentage: 0,
      last_device: 'web',
      updated_at: new Date(),
    }
    for (const percentage of [-1, 101]) {
      await assert.rejects(
        () => db.table('reading_progress').insert({ ...row, percentage }),
        /reading_progress_percentage_range/
      )
    }
    await assert.rejects(
      () => db.table('reading_progress').insert({ ...row, book_id: 2147483647 }),
      /foreign key constraint/
    )
    await db.table('reading_progress').insert(row)
    await assert.rejects(
      () => db.table('reading_progress').insert(row),
      /reading_progress_book_id_user_id_unique/
    )
    await assert.rejects(
      () => db.from('books').where('id', title.id).delete(),
      /foreign key constraint/
    )
  })
})
