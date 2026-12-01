import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import { test } from '@japa/runner'
import { truncateDatabase } from '../helpers/database.js'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import Book from '#models/book'
import License from '#models/license'

type AnnotationResource = {
  id: number
  userId: number
  bookId: number
  type: 'bookmark' | 'highlight'
  startPosition: string
  endPosition: string | null
  highlightedText: string | null
  note: string | null
  color: string
  createdAt: string
  updatedAt: string
}
const url = (bookId: number | string, id?: number | string): string =>
  `/api/v1/library/${bookId}/annotations${id === undefined ? '' : `/${id}`}`
const bookmark = { type: 'bookmark', startPosition: '12', color: '#FACC15' }
const highlight = {
  type: 'highlight',
  startPosition: 'epubcfi(/6/2!/4/2/1:0)',
  endPosition: 'epubcfi(/6/2!/4/2/1:20)',
  highlightedText: 'Um trecho do livro',
  note: 'Minha observação',
  color: '#AABBCC',
}
function resource(response: { body(): unknown }) {
  return (response.body() as { data: AnnotationResource }).data
}
function page(response: { body(): unknown }) {
  return response.body() as {
    data: AnnotationResource[]
    metadata: { total: number; nextPageUrl: string; perPage: number }
  }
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
    fullName: 'Leitor de marcações',
    email: `${randomUUID()}@livraria.test`,
    password: 'SenhaTeste123!',
    role,
    isActive,
  })
}
async function book() {
  return Book.create({
    title: randomUUID(),
    synopsis: 'Sinopse',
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

test.group('Marcações e anotações | API', (group) => {
  group.each.setup(() => truncateDatabase())

  test('mantém a edição da marcação capturada mais recentemente', async ({ client, assert }) => {
    const title = await book()
    const reader = await user()
    await grant(reader, title)
    const created = await client.post(url(title.id)).loginAs(reader).json(highlight)
    created.assertStatus(201)
    const path = url(title.id, resource(created).id)
    const send = (body: object) => client.patch(path).loginAs(reader).json(body)
    const capturedAt = DateTime.utc().plus({ seconds: 2 }).toISO()!
    const recent = await send({ note: 'Nota recente', capturedAt })
    recent.assertStatus(200)
    assert.equal(resource(recent).updatedAt, capturedAt)
    for (const time of [DateTime.utc().minus({ seconds: 1 }).toISO()!, capturedAt]) {
      const delayed = await send({ note: 'Nota atrasada', capturedAt: time })
      delayed.assertStatus(200)
      assert.deepEqual(resource(delayed), resource(recent))
    }
    await expectStatus(send({ capturedAt }), 422)
    await expectStatus(send({ note: 'No futuro', capturedAt: DateTime.utc().plus({ minutes: 2 }).toISO() }), 422)
    const stored = await client.get(path).loginAs(reader)
    assert.deepEqual(resource(stored), resource(recent))
  })

  test('bloqueia destaques no mesmo intervalo mesmo em envios concorrentes', async ({
    client,
    assert,
  }) => {
    const title = await book()
    const reader = await user()
    await grant(reader, title)
    const send = (data: typeof highlight) => client.post(url(title.id)).loginAs(reader).json(data)
    const results = await Promise.all([send(highlight), send({ ...highlight, note: 'Outra nota' })])
    assert.deepEqual(results.map((result) => result.status()).sort(), [201, 409])
    results
      .find((result) => result.status() === 409)!
      .assertBodyContains({ code: 'HIGHLIGHT_ALREADY_EXISTS' })
    await expectStatus(send({ ...highlight, startPosition: 'epubcfi(/6/4!/4/2/1:0)' }), 201)
  })

  test('todas as operações exigem token, conta ativa e licença própria', async ({ client }) => {
    const title = await book()
    const reader = await user()
    const inactive = await user('reader', false)
    await grant(inactive, title)
    for (const actor of [undefined, inactive, reader]) {
      const expected = actor === undefined ? 401 : actor === inactive ? 403 : 404
      const requests = [
        client.get(url(title.id)),
        client.post(url(title.id)).json(bookmark),
        client.get(url(title.id, 1)),
        client.put(url(title.id, 1)).json({ note: 'teste' }),
        client.patch(url(title.id, 1)).json({ note: 'teste' }),
        client.delete(url(title.id, 1)),
      ]
      for (const request of requests) {
        if (actor) request.loginAs(actor)
        await expectStatus(request, expected)
      }
    }
  })

  test('cria várias marcações, consulta, altera, limpa nota e exclui fisicamente', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    await grant(reader, title)
    const empty = await client.get(url(title.id)).loginAs(reader)
    empty.assertStatus(200)
    assert.isEmpty(page(empty).data)
    const created = await client
      .post(url(title.id))
      .loginAs(reader)
      .json({ ...bookmark, note: '  Reler  ' })
    created.assertStatus(201)
    const first = resource(created)
    assert.equal(first.userId, reader.id)
    assert.equal(first.note, 'Reler')
    assert.isNull(first.endPosition)
    assert.isNull(first.highlightedText)
    assert.isTrue(DateTime.fromISO(first.createdAt).isValid)
    const duplicatePosition = await client.post(url(title.id)).loginAs(reader).json(bookmark)
    duplicatePosition.assertStatus(201)
    assert.notEqual(resource(duplicatePosition).id, first.id)
    const selected = await client.post(url(title.id)).loginAs(reader).json(highlight)
    selected.assertStatus(201)
    const read = await client.get(url(title.id, first.id)).loginAs(reader)
    read.assertStatus(200)
    assert.deepEqual(resource(read), first)
    const changed = await client
      .patch(url(title.id, first.id))
      .loginAs(reader)
      .json({ note: null, color: '#123abc' })
    changed.assertStatus(200)
    assert.equal(resource(changed).id, first.id)
    assert.equal(resource(changed).startPosition, '12')
    assert.equal(resource(changed).createdAt, first.createdAt)
    assert.isNull(resource(changed).note)
    const removed = await client.delete(url(title.id, first.id)).loginAs(reader)
    removed.assertStatus(204)
    assert.notExists(await db.from('annotations').where('id', first.id).first())
    await expectStatus(client.get(url(title.id, first.id)).loginAs(reader), 404)
    await expectStatus(
      client.patch(url(title.id, first.id)).loginAs(reader).json({ note: 'não recriar' }),
      404
    )
    await expectStatus(client.delete(url(title.id, first.id)).loginAs(reader), 404)
    assert.lengthOf(await db.from('annotations'), 2)
  })

  test('isola leitores licenciados, livro da rota e perfis internos', async ({
    client,
    assert,
  }) => {
    const alice = await user()
    const title = await book()
    const other = await book()
    await grant(alice, title)
    await grant(alice, other)
    const saved = await client.post(url(title.id)).loginAs(alice).json(bookmark)
    saved.assertStatus(201)
    const id = resource(saved).id
    for (const role of ['reader', 'admin', 'editor', 'support'] as const) {
      const actor = await user(role)
      await grant(actor, title)
      const listed = await client.get(url(title.id)).loginAs(actor).qs({ userId: alice.id })
      listed.assertStatus(200)
      assert.isEmpty(page(listed).data)
      await expectStatus(client.get(url(title.id, id)).loginAs(actor), 404)
      await expectStatus(
        client.patch(url(title.id, id)).loginAs(actor).json({ note: 'roubar' }),
        404
      )
      await expectStatus(client.delete(url(title.id, id)).loginAs(actor), 404)
    }
    await expectStatus(client.get(url(other.id, id)).loginAs(alice), 404)
    await expectStatus(client.put(url(other.id, id)).loginAs(alice).json({ note: 'mover' }), 404)
    await expectStatus(client.delete(url(other.id, id)).loginAs(alice), 404)
    const forged = await client
      .post(url(title.id))
      .loginAs(alice)
      .json({
        ...bookmark,
        userId: 2147483647,
        bookId: other.id,
        id,
        createdAt: '2999-01-01',
        updatedAt: '2999-01-01',
      })
    forged.assertStatus(201)
    assert.equal(resource(forged).userId, alice.id)
    assert.equal(resource(forged).bookId, title.id)
    assert.notEqual(resource(forged).id, id)
    assert.isBelow(DateTime.fromISO(resource(forged).createdAt).year, 2999)
    const untouched = await client.get(url(title.id, id)).loginAs(alice)
    assert.deepEqual(resource(untouched), resource(saved))
  })

  test('pagina e filtra por tipo mantendo filtros nos próximos links', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    await grant(reader, title)
    for (const body of [bookmark, highlight, bookmark]) {
      await expectStatus(client.post(url(title.id)).loginAs(reader).json(body), 201)
    }
    const response = await client
      .get(url(title.id))
      .loginAs(reader)
      .qs({ type: 'bookmark', perPage: 1 })
    response.assertStatus(200)
    const first = page(response)
    assert.equal(first.metadata.total, 2)
    assert.lengthOf(first.data, 1)
    const next = await client.get(first.metadata.nextPageUrl).loginAs(reader)
    next.assertStatus(200)
    const second = page(next)
    assert.equal(second.metadata.total, 2)
    assert.equal(second.metadata.perPage, 1)
    assert.lengthOf(second.data, 1)
    assert.equal(second.data[0].type, 'bookmark')
    assert.isBelow(second.data[0].id, first.data[0].id)
  })

  test('valida tipos, posições, cores, limites e coerência sem gravar payload inválido', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    await grant(reader, title)
    const invalid = [
      {},
      { ...bookmark, type: 'note' },
      { ...bookmark, startPosition: ' ' },
      { ...bookmark, startPosition: 'x'.repeat(2049) },
      { ...bookmark, color: 'yellow' },
      { ...bookmark, color: '#FFF' },
      { ...bookmark, endPosition: '13' },
      { ...bookmark, highlightedText: 'trecho' },
      { ...highlight, endPosition: null },
      { ...highlight, highlightedText: ' ' },
      { ...highlight, highlightedText: 'x'.repeat(10001) },
      { ...bookmark, note: 'x'.repeat(2001) },
    ]
    for (const body of invalid)
      await expectStatus(client.post(url(title.id)).loginAs(reader).json(body), 422)
    assert.isEmpty(await db.from('annotations'))
    const saved = await client.post(url(title.id)).loginAs(reader).json(highlight)
    saved.assertStatus(201)
    const id = resource(saved).id
    for (const body of [
      {},
      { userId: reader.id },
      { type: null },
      { startPosition: null },
      { color: null },
      { endPosition: null },
      { highlightedText: null },
      { type: 'bookmark' },
    ]) {
      await expectStatus(client.patch(url(title.id, id)).loginAs(reader).json(body), 422)
    }
    const read = await client.get(url(title.id, id)).loginAs(reader)
    assert.deepEqual(resource(read), resource(saved))
    const boundary = await client
      .post(url(title.id))
      .loginAs(reader)
      .json({
        ...highlight,
        startPosition: 'x'.repeat(2048),
        endPosition: 'y'.repeat(2048),
        highlightedText: 'z'.repeat(10000),
        note: 'n'.repeat(2000),
      })
    boundary.assertStatus(201)
  })

  test('update parcial valida estado final e aceita troca coerente de tipo', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    await grant(reader, title)
    const saved = await client.post(url(title.id)).loginAs(reader).json(highlight)
    saved.assertStatus(201)
    const id = resource(saved).id
    const changed = await client
      .put(url(title.id, id))
      .loginAs(reader)
      .json({ note: 'Nova nota', updatedAt: '2999-01-01', userId: 123 })
    changed.assertStatus(200)
    assert.equal(resource(changed).endPosition, highlight.endPosition)
    assert.equal(resource(changed).userId, reader.id)
    assert.isBelow(DateTime.fromISO(resource(changed).updatedAt).year, 2999)
    const switched = await client
      .patch(url(title.id, id))
      .loginAs(reader)
      .json({ type: 'bookmark', endPosition: null, highlightedText: null })
    switched.assertStatus(200)
    assert.equal(resource(switched).type, 'bookmark')
    assert.equal(resource(switched).note, 'Nova nota')
  })

  test('parâmetros e filtros inválidos são rejeitados', async ({ client }) => {
    const reader = await user()
    const title = await book()
    await grant(reader, title)
    for (const id of ['abc', '0', '-1', '1.5', '2147483648']) {
      await expectStatus(client.get(url(id)).loginAs(reader), 422)
      await expectStatus(client.get(url(title.id, id)).loginAs(reader), 422)
    }
    for (const query of [{ page: 0 }, { perPage: 101 }, { type: 'other' }]) {
      await expectStatus(client.get(url(title.id)).loginAs(reader).qs(query), 422)
    }
  })

  test('licença preserva acesso com livro indisponível/excluído e sem arquivo; revogação bloqueia sem apagar', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    const license = await grant(reader, title)
    title.merge({ status: 'unavailable', deletedAt: DateTime.utc() })
    await title.save()
    const saved = await client.post(url(title.id)).loginAs(reader).json(bookmark)
    saved.assertStatus(201)
    const id = resource(saved).id
    license.merge({ status: 'revoked', revokedAt: DateTime.utc(), accessVersion: 2 })
    await license.save()
    await expectStatus(client.get(url(title.id)).loginAs(reader), 404)
    await expectStatus(client.get(url(title.id, id)).loginAs(reader), 404)
    await expectStatus(
      client.patch(url(title.id, id)).loginAs(reader).json({ note: 'bloqueado' }),
      404
    )
    await expectStatus(client.delete(url(title.id, id)).loginAs(reader), 404)
    license.merge({ status: 'active', revokedAt: null, accessVersion: 3 })
    await license.save()
    const restored = await client.get(url(title.id, id)).loginAs(reader)
    restored.assertStatus(200)
    assert.deepEqual(resource(restored), resource(saved))
  })

  test('criações simultâneas mantêm várias marcações independentes', async ({ client, assert }) => {
    const reader = await user()
    const title = await book()
    await grant(reader, title)
    const responses = await Promise.all(
      [1, 2, 3, 4].map((index) =>
        client
          .post(url(title.id))
          .loginAs(reader)
          .json({ ...bookmark, note: `nota-${index}` })
      )
    )
    responses.forEach((response) => response.assertStatus(201))
    assert.equal(new Set(responses.map((response) => resource(response).id)).size, 4)
    assert.lengthOf(await db.from('annotations'), 4)
  })

  test('edições parciais simultâneas preservam os campos omitidos pela outra', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    await grant(reader, title)
    const saved = await client.post(url(title.id)).loginAs(reader).json(bookmark)
    saved.assertStatus(201)
    const id = resource(saved).id
    const responses = await Promise.all([
      client.patch(url(title.id, id)).loginAs(reader).json({ note: 'nota nova' }),
      client.patch(url(title.id, id)).loginAs(reader).json({ color: '#112233' }),
    ])
    responses.forEach((response) => response.assertStatus(200))
    const read = await client.get(url(title.id, id)).loginAs(reader)
    read.assertStatus(200)
    assert.equal(resource(read).note, 'nota nova')
    assert.equal(resource(read).color, '#112233')
  })

  test('revogação concorrente bloqueia criar, editar e excluir sem apagar dados', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    const license = await grant(reader, title)
    const saved = await client.post(url(title.id)).loginAs(reader).json(bookmark)
    saved.assertStatus(201)
    const id = resource(saved).id
    const held = await db.transaction()
    await held.rawQuery('SELECT id FROM users WHERE id = ? FOR NO KEY UPDATE', [reader.id])
    await held
      .from('licenses')
      .where('id', license.id)
      .update({ status: 'revoked', revoked_at: new Date(), access_version: 2 })
    const writing = [
      client.post(url(title.id)).loginAs(reader).json(bookmark),
      client.patch(url(title.id, id)).loginAs(reader).json({ note: 'bloqueado' }),
      client.delete(url(title.id, id)).loginAs(reader),
    ].map((request) => request.then((response) => response))
    try {
      let waiting = false
      for (let attempt = 0; attempt < 80 && !waiting; attempt++) {
        const result = await db.rawQuery(
          "SELECT EXISTS (SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock' AND (query LIKE '%FROM users%' OR query LIKE '%licenses%')) AS waiting"
        )
        waiting = result.rows[0].waiting
        if (!waiting) await new Promise((resolve) => setTimeout(resolve, 25))
      }
      assert.isTrue(waiting, 'a mutação deve aguardar a revogação em andamento')
      await held.commit()
      const responses = await Promise.all(writing)
      responses.forEach((response) => response.assertStatus(404))
    } finally {
      if (!held.isCompleted) await held.rollback()
      await Promise.all(writing)
    }
    assert.lengthOf(await db.from('annotations'), 1)
    await license.refresh()
    license.merge({ status: 'active', revokedAt: null, accessVersion: 3 })
    await license.save()
    const restored = await client.get(url(title.id, id)).loginAs(reader)
    restored.assertStatus(200)
    assert.deepEqual(resource(restored), resource(saved))
  })

  test('PostgreSQL garante tipo, cor, coerência, FKs e permite várias por usuário/livro', async ({
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    const row = {
      user_id: reader.id,
      book_id: title.id,
      type: 'bookmark',
      start_position: '1',
      color: '#FACC15',
      created_at: new Date(),
      updated_at: new Date(),
    }
    await assert.rejects(
      () => db.table('annotations').insert({ ...row, type: 'other' }),
      /annotations_type_check/
    )
    await assert.rejects(
      () => db.table('annotations').insert({ ...row, color: 'yellow' }),
      /annotations_color_hex/
    )
    await assert.rejects(
      () => db.table('annotations').insert({ ...row, type: 'highlight' }),
      /annotations_type_fields_check/
    )
    await assert.rejects(
      () => db.table('annotations').insert({ ...row, end_position: '2' }),
      /annotations_type_fields_check/
    )
    await assert.rejects(
      () => db.table('annotations').insert({ ...row, book_id: 2147483647 }),
      /foreign key constraint/
    )
    await db.table('annotations').insert([row, row])
    assert.lengthOf(await db.from('annotations'), 2)
    await assert.rejects(
      () => db.from('books').where('id', title.id).delete(),
      /foreign key constraint/
    )
  })
})
