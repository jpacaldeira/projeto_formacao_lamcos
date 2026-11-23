import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import { test } from '@japa/runner'
import { truncateDatabase } from '../helpers/database.js'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import Book from '#models/book'
import License from '#models/license'

const own = (id: number): string => `/api/v1/library/${id}/review`
const publicUrl = (id: number): string => `/api/v1/catalog/books/${id}/reviews`
type ReviewBody = {
  data: {
    id: number
    rating: number
    comment: string | null
    moderationStatus: string
    userId: number
    hiddenReason: string | null
  }
}
function data(response: { body(): unknown }) {
  return (response.body() as ReviewBody).data
}
async function status(request: PromiseLike<{ assertStatus(value: number): void }>, value: number) {
  const response = await request
  response.assertStatus(value)
}
async function user(role: User['role'] = 'reader') {
  return User.create({
    fullName: 'Teste de avaliações',
    email: `${randomUUID()}@livraria.test`,
    password: 'SenhaTeste123!',
    role,
    isActive: true,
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
async function average(title: Book) {
  await title.refresh()
  return title.averageRating === null ? null : Number(title.averageRating)
}

test.group('Avaliações | API', (group) => {
  group.each.setup(() => truncateDatabase())

  test('CRUD próprio, nota média e unicidade por leitor/livro', async ({ client, assert }) => {
    const reader = await user()
    const other = await user()
    const title = await book()
    await grant(reader, title)
    await grant(other, title)
    const empty = await client.get(own(title.id)).loginAs(reader)
    empty.assertStatus(200)
    assert.isNull(data(empty))
    const created = await client
      .post(own(title.id))
      .loginAs(reader)
      .json({ rating: 5, comment: '  Ótimo  ', userId: other.id, moderationStatus: 'hidden' })
    created.assertStatus(201)
    assert.equal(data(created).userId, reader.id)
    assert.equal(data(created).comment, 'Ótimo')
    assert.equal(data(created).moderationStatus, 'visible')
    assert.equal(await average(title), 5)
    await status(client.post(own(title.id)).loginAs(reader).json({ rating: 1 }), 409)
    await status(client.post(own(title.id)).loginAs(other).json({ rating: 2 }), 201)
    assert.equal(await average(title), 3.5)
    const changed = await client
      .patch(own(title.id))
      .loginAs(reader)
      .json({ rating: 3, comment: null })
    changed.assertStatus(200)
    assert.isNull(data(changed).comment)
    assert.equal(await average(title), 2.5)
    await status(client.delete(own(title.id)).loginAs(reader), 204)
    assert.equal(await average(title), 2)
    await status(client.delete(own(title.id)).loginAs(other), 204)
    assert.isNull(await average(title))
    assert.isEmpty(await db.from('reviews'))
  })

  test('a lista identifica somente autores com perfil público e ativo', async ({
    client,
    assert,
  }) => {
    const title = await book()
    const visibleReader = await user()
    const privateReader = await user()
    await visibleReader.merge({ isPublic: true, avatarPath: 'public.png' }).save()
    await privateReader.merge({ avatarPath: 'private.png' }).save()

    const reviewIds = []
    for (const reader of [visibleReader, privateReader]) {
      await grant(reader, title)
      const review = await client.post(own(title.id)).loginAs(reader).json({ rating: 5 })
      review.assertStatus(201)
      reviewIds.push(data(review).id)
    }

    async function reviewsById() {
      const response = await client.get(publicUrl(title.id))
      response.assertStatus(200)
      response.assertHeader('cache-control', 'private, no-store')
      const { data: reviews } = response.body() as { data: { id: number; reader: unknown }[] }
      return new Map(reviews.map((review) => [review.id, review]))
    }

    const reviews = await reviewsById()
    assert.deepEqual(reviews.get(reviewIds[0])?.reader, {
      id: visibleReader.id,
      fullName: visibleReader.fullName,
      avatarUrl: `/api/v1/readers/${visibleReader.id}/avatar`,
    })
    assert.isNull(reviews.get(reviewIds[1])?.reader)
    await visibleReader.merge({ avatarPath: null }).save()
    const withoutPhoto = await reviewsById()
    assert.deepEqual(withoutPhoto.get(reviewIds[0])?.reader, {
      id: visibleReader.id,
      fullName: visibleReader.fullName,
      avatarUrl: null,
    })
    await visibleReader.merge({ isPublic: false }).save()
    const privateReviews = await reviewsById()
    assert.isNull(privateReviews.get(reviewIds[0])?.reader)
    await visibleReader.merge({ isPublic: true, isActive: false }).save()
    const inactiveReviews = await reviewsById()
    assert.isNull(inactiveReviews.get(reviewIds[0])?.reader)
  })

  test('moderação com motivo auditada, oculta não reaparece ao editar e média exclui ocultas', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const support = await user('support')
    const admin = await user('admin')
    const title = await book()
    await grant(reader, title)
    const created = await client
      .post(own(title.id))
      .loginAs(reader)
      .json({ rating: 4, comment: 'Comentário' })
    created.assertStatus(201)
    const id = data(created).id
    await status(
      client.post(`/api/v1/reviews/${id}/hide`).loginAs(reader).json({ reason: 'teste' }),
      403
    )
    await status(
      client.post(`/api/v1/reviews/${id}/hide`).loginAs(support).json({ reason: ' ' }),
      422
    )
    await status(
      client.post(`/api/v1/reviews/${id}/hide`).loginAs(support).json({ reason: 'Inadequado' }),
      200
    )
    assert.isNull(await average(title))
    const hidden = await client.get(publicUrl(title.id))
    hidden.assertStatus(200)
    assert.isEmpty((hidden.body() as { data: unknown[] }).data)
    const edited = await client
      .patch(own(title.id))
      .loginAs(reader)
      .json({ comment: 'Editado', moderationStatus: 'visible', hiddenReason: null })
    edited.assertStatus(200)
    assert.equal(data(edited).moderationStatus, 'hidden')
    assert.isNull(await average(title))
    await status(client.post(`/api/v1/reviews/${id}/restore`).loginAs(admin), 200)
    assert.equal(await average(title), 4)
    const visible = await client.get(publicUrl(title.id))
    visible.assertStatus(200)
    const publicData = (visible.body() as { data: Record<string, unknown>[] }).data
    assert.lengthOf(publicData, 1)
    assert.notProperty(publicData[0], 'userId')
    assert.notProperty(publicData[0], 'hiddenReason')
    assert.lengthOf(await db.from('audit_logs').where('entity_type', 'reviews'), 2)
    for (const actor of [reader, await user('editor')])
      await status(client.get('/api/v1/reviews').loginAs(actor), 403)
  })

  test('licença e perfil controlam escrita; após revogação autor pode consultar e remover', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    await status(client.post(own(title.id)).json({ rating: 3 }), 401)
    await status(client.post(own(title.id)).loginAs(reader).json({ rating: 3 }), 404)
    for (const role of ['admin', 'editor', 'support'] as const) {
      const actor = await user(role)
      await grant(actor, title)
      await status(client.post(own(title.id)).loginAs(actor).json({ rating: 3 }), 403)
    }
    const license = await grant(reader, title)
    title.merge({ status: 'unavailable', deletedAt: DateTime.utc() })
    await title.save()
    await status(client.post(own(title.id)).loginAs(reader).json({ rating: 3 }), 201)
    await status(client.get(publicUrl(title.id)), 404)
    license.merge({ status: 'revoked', revokedAt: DateTime.utc(), accessVersion: 2 })
    await license.save()
    await status(client.patch(own(title.id)).loginAs(reader).json({ rating: 1 }), 404)
    const read = await client.get(own(title.id)).loginAs(reader)
    read.assertStatus(200)
    assert.equal(data(read).rating, 3)
    await status(client.delete(own(title.id)).loginAs(reader), 204)
    await status(client.delete(own(title.id)).loginAs(reader), 404)
  })

  test('validação e isolamento impedem payload inválido e alteração de avaliação alheia', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const bob = await user()
    const title = await book()
    await grant(reader, title)
    await grant(bob, title)
    for (const rating of [0, 6, 2.5, '3', null])
      await status(client.post(own(title.id)).loginAs(reader).json({ rating }), 422)
    await status(
      client
        .post(own(title.id))
        .loginAs(reader)
        .json({ rating: 5, comment: 'x'.repeat(1001) }),
      422
    )
    await status(
      client
        .post(own(title.id))
        .loginAs(reader)
        .json({ rating: 5, comment: 'x'.repeat(1000) }),
      201
    )
    await status(client.patch(own(title.id)).loginAs(reader).json({}), 422)
    await status(client.patch(own(title.id)).loginAs(reader).json({ rating: null }), 422)
    await status(
      client.patch(own(title.id)).loginAs(bob).json({ rating: 1, userId: reader.id }),
      404
    )
    await status(client.delete(own(title.id)).loginAs(bob).qs({ userId: reader.id }), 404)
    const missing = await client.get(own(title.id)).loginAs(bob)
    missing.assertStatus(200)
    assert.isNull(data(missing))
    assert.equal(await average(title), 5)
  })
  test('concorrência impede duplicata e mantém média coerente com as avaliações visíveis', async ({
    client,
    assert,
  }) => {
    const alice = await user()
    const bob = await user()
    const support = await user('support')
    const title = await book()
    await grant(alice, title)
    await grant(bob, title)
    const responses = await Promise.all(
      [4, 5].map((rating) => client.post(own(title.id)).loginAs(alice).json({ rating }))
    )
    assert.deepEqual(responses.map((response) => response.status()).sort(), [201, 409])
    const existing = await db.from('reviews').where('book_id', title.id).first()
    const concurrent = await Promise.all([
      client.post(own(title.id)).loginAs(bob).json({ rating: 2 }),
      client
        .post(`/api/v1/reviews/${existing.id}/hide`)
        .loginAs(support)
        .json({ reason: 'Moderação' }),
    ])
    concurrent[0].assertStatus(201)
    concurrent[1].assertStatus(200)
    assert.equal(await average(title), 2)
    const catalog = await client.get(`/api/v1/catalog/books/${title.id}`)
    catalog.assertStatus(200)
    assert.equal((catalog.body() as { data: { averageRating: number } }).data.averageRating, 2)
  })

  test('falha de auditoria reverte moderação e média atomicamente', async ({ client, assert }) => {
    const reader = await user()
    const support = await user('support')
    const title = await book()
    await grant(reader, title)
    const created = await client.post(own(title.id)).loginAs(reader).json({ rating: 4 })
    created.assertStatus(201)
    const id = data(created).id
    await db.rawQuery(
      "ALTER TABLE audit_logs ADD CONSTRAINT review_audit_failure CHECK (entity_type <> 'reviews') NOT VALID"
    )
    try {
      await status(
        client
          .post(`/api/v1/reviews/${id}/hide`)
          .loginAs(support)
          .json({ reason: 'Teste rollback' }),
        500
      )
      assert.equal(await average(title), 4)
      const stored = await db.from('reviews').where('id', id).first()
      assert.equal(stored.moderation_status, 'visible')
      assert.isEmpty(await db.from('audit_logs'))
    } finally {
      await db.rawQuery('ALTER TABLE audit_logs DROP CONSTRAINT review_audit_failure')
    }
  })

  test('paginação pública e administrativa preserva filtros e banco garante nota/unique', async ({
    client,
    assert,
  }) => {
    const title = await book()
    const staff = await user('admin')
    for (const rating of [2, 3, 5]) {
      const reader = await user()
      await grant(reader, title)
      await status(client.post(own(title.id)).loginAs(reader).json({ rating }), 201)
    }
    const first = await client.get(publicUrl(title.id)).qs({ perPage: 1 })
    first.assertStatus(200)
    const next = await client.get(
      (first.body() as { metadata: { nextPageUrl: string } }).metadata.nextPageUrl
    )
    next.assertStatus(200)
    assert.equal(
      (next.body() as { metadata: { total: number; perPage: number } }).metadata.total,
      3
    )
    const staffPage = await client
      .get('/api/v1/reviews')
      .loginAs(staff)
      .qs({ bookId: title.id, moderationStatus: 'visible', perPage: 1 })
    staffPage.assertStatus(200)
    const nextStaff = await client
      .get((staffPage.body() as { metadata: { nextPageUrl: string } }).metadata.nextPageUrl)
      .loginAs(staff)
    nextStaff.assertStatus(200)
    assert.equal((nextStaff.body() as { metadata: { total: number } }).metadata.total, 3)
    const row = await db.from('reviews').where('book_id', title.id).first()
    await assert.rejects(
      () => db.from('reviews').where('id', row.id).update({ rating: 0 }),
      /reviews_rating_range/
    )
    await assert.rejects(
      () => db.from('reviews').where('id', row.id).update({ moderation_status: 'hidden' }),
      /reviews_hidden_reason_check/
    )
    const duplicate = { ...row }
    delete duplicate.id
    await assert.rejects(
      () => db.table('reviews').insert(duplicate),
      /reviews_book_id_user_id_unique/
    )
  })
})
