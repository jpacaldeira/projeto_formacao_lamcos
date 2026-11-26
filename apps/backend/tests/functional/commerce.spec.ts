import { randomUUID } from 'node:crypto'
import { Readable } from 'node:stream'
import { mock } from 'node:test'
import { DateTime } from 'luxon'
import { test } from '@japa/runner'
import { truncateDatabase } from '../helpers/database.js'
import drive from '@adonisjs/drive/services/main'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import Book from '#models/book'
import Author from '#models/author'
import Category from '#models/category'
import router from '@adonisjs/core/services/router'
import { EBOOK_SIGNATURE_PURPOSE } from '#services/library_service'
import CommerceService from '#services/commerce_service'

function entityId(response: { body: () => unknown }) {
  const payload = response.body() as { data: { id: number } }
  if (!Number.isSafeInteger(payload.data.id))
    throw new Error('A resposta deve conter data.id numérico.')
  return payload.data.id
}

function progressPosition(response: { body: () => unknown }) {
  return (response.body() as { data: { position: string } }).data.position
}

async function user(role: User['role'] = 'reader') {
  return User.create({
    fullName: 'Teste de compra',
    email: `${randomUUID()}@livraria.test`,
    password: 'SenhaTeste123!',
    role,
    isActive: true,
  })
}
async function book(price = '29.90', promoPrice: string | null = null) {
  const ebookPath = `${randomUUID()}.pdf`
  await drive.use('ebooks').put(ebookPath, '%PDF-1.4\nconteudo sintetico de teste\n%%EOF')
  const record = await Book.create({
    title: `Livro ${randomUUID()}`,
    synopsis: 'Sinopse',
    publisher: 'Editora',
    publicationYear: 2026,
    pageCount: 30,
    language: 'pt-BR',
    price,
    promoPrice,
    status: 'published',
    coverPath: 'capa.png',
    ebookPath,
    format: 'pdf',
  })
  const author = await Author.create({ name: 'Autor de teste' })
  const category = await Category.create({
    name: randomUUID(),
    slug: randomUUID(),
    displayOrder: 0,
  })
  await db.table('author_book').insert({ author_id: author.id, book_id: record.id })
  await db.table('category_book').insert({ category_id: category.id, book_id: record.id })
  return record
}

test.group('Compra e biblioteca | API', (group) => {
  group.each.setup(() => truncateDatabase())
  group.each.setup(() => {
    const disk = drive.fake('ebooks')
    return () => disk[Symbol.dispose]()
  })

  test('abertura devolve URL de cinco minutos, formato e posição do próprio leitor', async ({
    client,
    assert,
  }) => {
    const [reader, other, admin] = await Promise.all([user(), user(), user('admin')])
    const title = await book()
    await CommerceService.courtesy(admin, reader.id, title.id)
    await CommerceService.courtesy(admin, other.id, title.id)
    await client
      .put(`/api/v1/library/${title.id}/progress`)
      .loginAs(reader)
      .json({ position: '12', percentage: 40, lastDevice: 'web' })
    const access = await client.post(`/api/v1/library/${title.id}/access`).loginAs(reader)
    access.assertStatus(200)
    assert.equal(access.body().data.expiresIn, 300)
    assert.equal(access.body().data.format, 'pdf')
    assert.equal(access.body().data.progress.position, '12')
    assert.equal(access.body().data.progress.percentage, 40)
    assert.include(access.body().data.url, 'signature=')
    const ownOther = await client.post(`/api/v1/library/${title.id}/access`).loginAs(other)
    assert.isNull(ownOther.body().data.progress)
    const unsignedUser = await client.get(access.body().data.url)
    unsignedUser.assertStatus(401)
    const otherUser = await client.get(access.body().data.url).loginAs(other)
    otherUser.assertStatus(403)
  })

  test('progresso atrasado não sobrescreve posição capturada mais recentemente', async ({
    client,
    assert,
  }) => {
    const [reader, admin] = await Promise.all([user(), user('admin')])
    const title = await book()
    await CommerceService.courtesy(admin, reader.id, title.id)
    const latest = DateTime.utc().minus({ seconds: 2 }).toISO()!
    const older = DateTime.utc().minus({ seconds: 5 }).toISO()!
    const path = `/api/v1/library/${title.id}/progress`
    const current = await client
      .put(path)
      .loginAs(reader)
      .json({ position: '12', percentage: 40, lastDevice: 'web', capturedAt: latest })
    current.assertStatus(200)
    const delayed = await client
      .put(path)
      .loginAs(reader)
      .json({ position: '3', percentage: 10, lastDevice: 'web', capturedAt: older })
    delayed.assertStatus(200)
    assert.equal(progressPosition(delayed), '12')
    const repeated = await client
      .put(path)
      .loginAs(reader)
      .json({ position: '2', percentage: 5, lastDevice: 'web', capturedAt: latest })
    assert.equal(progressPosition(repeated), '12')
    const future = await client
      .put(path)
      .loginAs(reader)
      .json({
        position: '1',
        percentage: 0,
        lastDevice: 'web',
        capturedAt: DateTime.utc().plus({ minutes: 1 }).toISO(),
      })
    future.assertStatus(422)
    const manual = await client
      .put(path)
      .loginAs(reader)
      .json({ position: '8', percentage: 25, lastDevice: 'mobile' })
    manual.assertStatus(200)
    assert.equal(progressPosition(manual), '8')
  })

  test('lock do dono é compatível com leitura de FK de auditoria concorrente', async ({
    assert,
  }) => {
    const admin = await user('admin')
    const title = await book()
    const held = await db.transaction()
    await held.rawQuery('SELECT id FROM users WHERE id = ? FOR KEY SHARE', [admin.id])
    let completed = false
    let timeout: ReturnType<typeof setTimeout> | undefined
    const writing = CommerceService.create(admin, {
      bookIds: [title.id],
      paymentMethod: 'pix',
    }).then((result) => {
      completed = true
      return result
    })
    try {
      await Promise.race([
        writing,
        new Promise((resolve) => {
          timeout = setTimeout(resolve, 1500)
        }),
      ])
      assert.isTrue(
        completed,
        'FK de auditoria não deve bloquear uma mutação que não altera a PK do dono'
      )
    } finally {
      if (timeout) clearTimeout(timeout)
      await held.rollback()
      await writing
    }
  })

  test('links de paginação do catálogo preservam filtros e tamanho de página', async ({
    client,
    assert,
  }) => {
    await book('10.00')
    await book('10.50')
    await book('50.00')
    const page = await client.get('/api/v1/catalog/books').qs({ maxPrice: 11, perPage: 1 })
    page.assertStatus(200)
    const next = await client.get(page.body().metadata.nextPageUrl!)
    next.assertStatus(200)
    const nextBody = next.body() as {
      data: unknown[]
      metadata: { total: number; perPage: number }
    }
    assert.equal(nextBody.metadata.total, 2)
    assert.equal(nextBody.metadata.perPage, 1)
    assert.lengthOf(nextBody.data, 1)
  })

  test('aprovações concorrentes não concedem duas licenças para o mesmo livro', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    const first = await client
      .post('/api/v1/orders')
      .loginAs(reader)
      .json({ bookIds: [title.id], paymentMethod: 'pix' })
    const second = await client
      .post('/api/v1/orders')
      .loginAs(reader)
      .json({ bookIds: [title.id], paymentMethod: 'card' })
    first.assertStatus(201)
    second.assertStatus(201)
    const responses = await Promise.all(
      [first, second].map((order) =>
        client
          .post(`/api/v1/orders/${entityId(order)}/simulate-payment`)
          .loginAs(reader)
          .json({ outcome: 'approved' })
      )
    )
    assert.deepEqual(responses.map((response) => response.status()).sort(), [200, 409])
    assert.lengthOf(await db.from('licenses').where('user_id', reader.id), 1)
    assert.lengthOf(await db.from('orders').where({ user_id: reader.id, status: 'paid' }), 1)
  })

  test('repetições concorrentes do mesmo pagamento são idempotentes', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    const order = await client
      .post('/api/v1/orders')
      .loginAs(reader)
      .json({ bookIds: [title.id], paymentMethod: 'pix' })
    order.assertStatus(201)
    const id = entityId(order)
    const responses = await Promise.all(
      [1, 2].map(() =>
        client
          .post(`/api/v1/orders/${id}/simulate-payment`)
          .loginAs(reader)
          .json({ outcome: 'approved' })
      )
    )
    responses.forEach((response) => response.assertStatus(200))
    assert.lengthOf(await db.from('licenses').where('user_id', reader.id), 1)
    assert.lengthOf(await db.from('audit_logs').where({ entity_type: 'orders', entity_id: id }), 2)
    assert.lengthOf(await db.from('audit_logs').where('entity_type', 'licenses'), 1)
  })

  test('falha na auditoria de concessão reverte pagamento e todas as licenças', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const titles = [await book(), await book()]
    const order = await client
      .post('/api/v1/orders')
      .loginAs(reader)
      .json({ bookIds: titles.map((title) => title.id), paymentMethod: 'pix' })
    order.assertStatus(201)
    const id = entityId(order)
    await db.rawQuery(
      "ALTER TABLE audit_logs ADD CONSTRAINT test_license_failure CHECK (entity_type <> 'licenses') NOT VALID"
    )
    try {
      const response = await client
        .post(`/api/v1/orders/${id}/simulate-payment`)
        .loginAs(reader)
        .json({ outcome: 'approved' })
      response.assertStatus(500)
      const stored = await db.from('orders').where('id', id).first()
      assert.equal(stored.status, 'pending')
      assert.isEmpty(await db.from('licenses'))
      assert.lengthOf(await db.from('audit_logs'), 1)
    } finally {
      await db.rawQuery('ALTER TABLE audit_logs DROP CONSTRAINT test_license_failure')
    }
  })

  test('falha de auditoria do reembolso preserva pedido pago e licença ativa', async ({
    client,
    assert,
  }) => {
    const [reader, support] = await Promise.all([user(), user('support')])
    const title = await book()
    const order = await client
      .post('/api/v1/orders')
      .loginAs(reader)
      .json({ bookIds: [title.id], paymentMethod: 'pix' })
    order.assertStatus(201)
    const id = entityId(order)
    const paid = await client
      .post(`/api/v1/orders/${id}/simulate-payment`)
      .loginAs(reader)
      .json({ outcome: 'approved' })
    paid.assertStatus(200)
    await db.rawQuery(
      "ALTER TABLE audit_logs ADD CONSTRAINT test_refund_failure CHECK (NOT (entity_type = 'orders' AND new_values->>'status' = 'refunded')) NOT VALID"
    )
    try {
      const response = await client
        .post(`/api/v1/orders/${id}/refund`)
        .loginAs(support)
        .json({ reason: 'Teste de rollback' })
      response.assertStatus(500)
      const stored = await db.from('orders').where('id', id).first()
      const license = await db.from('licenses').where('order_id', id).first()
      assert.equal(stored.status, 'paid')
      assert.equal(license.status, 'active')
      assert.isNull(license.revoked_at)
    } finally {
      await db.rawQuery('ALTER TABLE audit_logs DROP CONSTRAINT test_refund_failure')
    }
  })

  test('link expirado/adulterado, arquivo substituído e nova concessão invalidam URLs anteriores', async ({
    client,
  }) => {
    const [reader, admin, editor] = await Promise.all([user(), user('admin'), user('editor')])
    const title = await book()
    const grant = await client
      .post('/api/v1/licenses/courtesy')
      .loginAs(admin)
      .json({ userId: reader.id, bookId: title.id })
    grant.assertStatus(201)
    const access = await client.post(`/api/v1/library/${title.id}/access`).loginAs(reader)
    access.assertStatus(200)
    const url = access.body().data.url
    const parsed = new URL(url, 'http://localhost')
    const qs = Object.fromEntries(parsed.searchParams)
    delete qs.signature
    const expiredUrl = router.urlBuilder.signedUrlFor(
      'library.file',
      { bookId: title.id },
      { purpose: EBOOK_SIGNATURE_PURPOSE, expiresIn: -1, qs }
    )
    const expired = await client.get(expiredUrl).loginAs(reader)
    expired.assertStatus(403)
    parsed.searchParams.set('accessVersion', '999')
    const changed = await client.get(`${parsed.pathname}${parsed.search}`).loginAs(reader)
    changed.assertStatus(403)
    const replaced = await client
      .post(`/api/v1/books/${title.id}/ebook`)
      .loginAs(editor)
      .file('ebook', Buffer.from('%PDF-1.4\nnovo arquivo\n%%EOF'), { filename: 'novo.pdf' })
    replaced.assertStatus(200)
    const oldFile = await client.get(url).loginAs(reader)
    oldFile.assertStatus(403)
    const currentAccess = await client.post(`/api/v1/library/${title.id}/access`).loginAs(reader)
    currentAccess.assertStatus(200)
    const currentUrl = currentAccess.body().data.url
    const revoked = await client.post(`/api/v1/licenses/${entityId(grant)}/revoke`).loginAs(admin)
    revoked.assertStatus(200)
    const grantedAgain = await client
      .post('/api/v1/licenses/courtesy')
      .loginAs(admin)
      .json({ userId: reader.id, bookId: title.id })
    grantedAgain.assertStatus(201)
    const oldGrant = await client.get(currentUrl).loginAs(reader)
    oldGrant.assertStatus(403)
    const newAccess = await client.post(`/api/v1/library/${title.id}/access`).loginAs(reader)
    newAccess.assertStatus(200)
    const readable = await client.get(newAccess.body().data.url).loginAs(reader)
    readable.assertStatus(200)
    await reader.merge({ isActive: false }).save()
    const inactive = await client.get(newAccess.body().data.url).loginAs(reader)
    inactive.assertStatus(403)
  })

  test('recompra após reembolso preserva nova concessão se reembolso antigo for repetido', async ({
    client,
    assert,
  }) => {
    const [reader, support] = await Promise.all([user(), user('support')])
    const title = await book()
    const buy = async () => {
      const response = await client
        .post('/api/v1/orders')
        .loginAs(reader)
        .json({ bookIds: [title.id], paymentMethod: 'card' })
      response.assertStatus(201)
      const id = entityId(response)
      const approved = await client
        .post(`/api/v1/orders/${id}/simulate-payment`)
        .loginAs(reader)
        .json({ outcome: 'approved' })
      approved.assertStatus(200)
      return id
    }
    const firstId = await buy()
    const refunded = await client
      .post(`/api/v1/orders/${firstId}/refund`)
      .loginAs(support)
      .json({ reason: 'Primeira compra' })
    refunded.assertStatus(200)
    const secondId = await buy()
    const repeated = await client
      .post(`/api/v1/orders/${firstId}/refund`)
      .loginAs(support)
      .json({ reason: 'Repetição' })
    repeated.assertStatus(200)
    const licenses = await db.from('licenses').where('user_id', reader.id)
    assert.lengthOf(licenses, 1)
    assert.equal(licenses[0].status, 'active')
    assert.equal(licenses[0].order_id, secondId)
  })

  test('catálogo público filtra preço promocional e oculta rascunhos e exclusões', async ({
    client,
    assert,
  }) => {
    const promo = await book('50.00', '10.00')
    const normal = await book('30.00')
    const hidden = await book('5.00')
    await hidden.merge({ status: 'draft' }).save()
    const filtered = await client.get('/api/v1/catalog/books').qs({ minPrice: 9, maxPrice: 11 })
    filtered.assertStatus(200)
    assert.deepEqual(
      filtered.body().data.map((item) => item.id),
      [promo.id]
    )
    assert.notProperty(filtered.body().data[0], 'ebookPath')
    const search = await client.get('/api/v1/catalog/books').qs({ search: 'Autor de teste' })
    search.assertStatus(200)
    assert.lengthOf(search.body().data, 2)
    const category = await db.from('category_book').where('book_id', promo.id).firstOrFail()
    await db.from('categories').where('id', category.category_id).update({ name: 'Ficção histórica' })
    const author = await db.from('author_book').where('book_id', promo.id).firstOrFail()
    const combined = await client.get('/api/v1/catalog/books').qs({
      search: 'historca ficcao autor', authorId: author.author_id, categoryId: category.category_id,
      minPrice: 9, maxPrice: 11, perPage: 1,
    })
    combined.assertStatus(200)
    assert.deepEqual(combined.body().data.map((item) => item.id), [promo.id])
    await normal.merge({ deletedAt: DateTime.utc() }).save()
    const invisible = await client.get(`/api/v1/catalog/books/${normal.id}`)
    invisible.assertStatus(404)
  })

  test('licença ativa preserva o arquivo de um livro retirado da loja', async ({ client, assert }) => {
    const [reader, editor, support] = await Promise.all([user(), user('editor'), user('support')])
    const title = await book()
    const order = await client.post('/api/v1/orders').loginAs(reader)
      .json({ bookIds: [title.id], paymentMethod: 'pix' })
    order.assertStatus(201)
    const orderUrl = `/api/v1/orders/${entityId(order)}`
    const paid = await client.post(`${orderUrl}/simulate-payment`).loginAs(reader)
      .json({ outcome: 'approved' })
    paid.assertStatus(200)

    const bookUrl = `/api/v1/books/${title.id}`
    const unavailable = await client.patch(bookUrl).loginAs(editor).json({ status: 'unavailable' })
    unavailable.assertStatus(200)
    const removal = await client.delete(`${bookUrl}/ebook`).loginAs(editor)
    removal.assertStatus(409)
    removal.assertBodyContains({ code: 'EBOOK_HAS_ACTIVE_LICENSES' })
    const access = await client.post(`/api/v1/library/${title.id}/access`).loginAs(reader)
    access.assertStatus(200)
    const file = await client.get(access.body().data.url).loginAs(reader)
    file.assertStatus(200)

    const refunded = await client.post(`${orderUrl}/refund`).loginAs(support).json({ reason: 'Teste' })
    refunded.assertStatus(200)
    const revoked = await client.get(access.body().data.url).loginAs(reader)
    revoked.assertStatus(403)
    const removed = await client.delete(`${bookUrl}/ebook`).loginAs(editor)
    removed.assertStatus(200)
    assert.isFalse(await drive.use('ebooks').exists(title.ebookPath!))
  })

  test('total zero é válido e total acima da precisão do banco é rejeitado', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const free = await book('0.00')
    const zero = await client
      .post('/api/v1/orders')
      .loginAs(reader)
      .json({ bookIds: [free.id], paymentMethod: 'pix' })
    zero.assertStatus(201)
    zero.assertBodyContains({ data: { totalAmount: 0 } })
    const high = [await book('999999.99'), await book('999999.99')]
    const tooLarge = await client
      .post('/api/v1/orders')
      .loginAs(reader)
      .json({ bookIds: high.map((item) => item.id), paymentMethod: 'pix' })
    tooLarge.assertStatus(422)
    assert.lengthOf(await db.from('orders'), 1)
  })

  test('compra com snapshot, aprovação idempotente e biblioteca imediata', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const first = await book('29.90', '19.90')
    const second = await book('0.20')
    const created = await client
      .post('/api/v1/orders')
      .loginAs(reader)
      .json({
        bookIds: [first.id, second.id],
        paymentMethod: 'pix',
        totalAmount: 0.01,
        userId: 999,
        status: 'paid',
      })
    created.assertStatus(201)
    created.assertBodyContains({
      data: { userId: reader.id, status: 'pending', totalAmount: 20.1 },
    })
    const id = entityId(created)
    await first.merge({ price: '99.90', promoPrice: null }).save()
    const approved = await client
      .post(`/api/v1/orders/${id}/simulate-payment`)
      .loginAs(reader)
      .json({ outcome: 'approved' })
    approved.assertStatus(200)
    approved.assertBodyContains({ data: { status: 'paid', totalAmount: 20.1 } })
    const retry = await client
      .post(`/api/v1/orders/${id}/simulate-payment`)
      .loginAs(reader)
      .json({ outcome: 'approved' })
    retry.assertStatus(200)
    assert.lengthOf(await db.from('licenses').where('user_id', reader.id), 2)
    const library = await client.get('/api/v1/library').loginAs(reader)
    library.assertStatus(200)
    assert.lengthOf(library.body().data, 2)
    const duplicate = await client
      .post('/api/v1/orders')
      .loginAs(reader)
      .json({ bookIds: [first.id], paymentMethod: 'card' })
    duplicate.assertStatus(409)
    const immutable = await client
      .patch(`/api/v1/orders/${id}`)
      .loginAs(reader)
      .json({ totalAmount: 0 })
    immutable.assertStatus(404)
  })

  test('leitor isolado e editor sem acesso financeiro; atendimento não cria nem confirma', async ({
    client,
    assert,
  }) => {
    const [one, other, editor, support] = await Promise.all([
      user(),
      user(),
      user('editor'),
      user('support'),
    ])
    const title = await book()
    const created = await client
      .post('/api/v1/orders')
      .loginAs(one)
      .json({ bookIds: [title.id], paymentMethod: 'card' })
    created.assertStatus(201)
    const id = entityId(created)
    const denied = await client.get(`/api/v1/orders/${id}`).loginAs(other)
    denied.assertStatus(404)
    const list = await client.get('/api/v1/orders').loginAs(other).qs({ userId: one.id })
    list.assertStatus(200)
    assert.isEmpty(list.body().data)
    const editorOrders = await client.get('/api/v1/orders').loginAs(editor)
    editorOrders.assertStatus(403)
    const supportCreate = await client
      .post('/api/v1/orders')
      .loginAs(support)
      .json({ bookIds: [title.id], paymentMethod: 'pix' })
    supportCreate.assertStatus(403)
    const supportPay = await client
      .post(`/api/v1/orders/${id}/simulate-payment`)
      .loginAs(support)
      .json({ outcome: 'approved' })
    supportPay.assertStatus(403)
    const supportRead = await client.get(`/api/v1/orders/${id}`).loginAs(support)
    supportRead.assertStatus(200)
    const noToken = await client.get('/api/v1/orders')
    noToken.assertStatus(401)
  })

  test('recusa/cancelamento não criam licenças e transições inválidas são bloqueadas', async ({
    client,
    assert,
  }) => {
    const reader = await user()
    const title = await book()
    const create = () =>
      client
        .post('/api/v1/orders')
        .loginAs(reader)
        .json({ bookIds: [title.id], paymentMethod: 'card' })
    const refused = await create()
    refused.assertStatus(201)
    const id = entityId(refused)
    const simulation = await client
      .post(`/api/v1/orders/${id}/simulate-payment`)
      .loginAs(reader)
      .json({ outcome: 'refused' })
    simulation.assertStatus(200)
    simulation.assertBodyContains({ data: { status: 'refused' } })
    const invalid = await client
      .post(`/api/v1/orders/${id}/simulate-payment`)
      .loginAs(reader)
      .json({ outcome: 'approved' })
    invalid.assertStatus(409)
    const pending = await create()
    pending.assertStatus(201)
    const cancelled = await client
      .post(`/api/v1/orders/${entityId(pending)}/cancel`)
      .loginAs(reader)
    cancelled.assertStatus(200)
    cancelled.assertBodyContains({ data: { status: 'cancelled' } })
    assert.isEmpty(await db.from('licenses'))
  })

  test('entrada inválida e livros retirados da loja não geram compra', async ({ client }) => {
    const reader = await user()
    const title = await book()
    for (const payload of [
      { bookIds: [], paymentMethod: 'pix' },
      { bookIds: [title.id, title.id], paymentMethod: 'pix' },
      { bookIds: [String(title.id)], paymentMethod: 'pix' },
      { bookIds: [title.id], paymentMethod: 'cash' },
    ]) {
      const invalid = await client.post('/api/v1/orders').loginAs(reader).json(payload)
      invalid.assertStatus(422)
    }
    const pending = await client
      .post('/api/v1/orders')
      .loginAs(reader)
      .json({ bookIds: [title.id], paymentMethod: 'pix' })
    pending.assertStatus(201)
    await title.merge({ status: 'unavailable' }).save()
    const purchase = await client
      .post('/api/v1/orders')
      .loginAs(reader)
      .json({ bookIds: [title.id], paymentMethod: 'pix' })
    purchase.assertStatus(409)
    const confirmation = await client
      .post(`/api/v1/orders/${entityId(pending)}/simulate-payment`)
      .loginAs(reader)
      .json({ outcome: 'approved' })
    confirmation.assertStatus(409)
    const catalog = await client.get('/api/v1/catalog/books')
    catalog.assertStatus(200)
    catalog.assertBodyContains({ data: [] })
  })

  test('cortesia só admin, reembolso revoga e recompra reutiliza licença', async ({
    client,
    assert,
  }) => {
    const [reader, admin, support] = await Promise.all([user(), user('admin'), user('support')])
    const title = await book()
    const courtesyDenied = await client
      .post('/api/v1/licenses/courtesy')
      .loginAs(support)
      .json({ userId: reader.id, bookId: title.id })
    courtesyDenied.assertStatus(403)
    const courtesy = await client
      .post('/api/v1/licenses/courtesy')
      .loginAs(admin)
      .json({ userId: reader.id, bookId: title.id })
    courtesy.assertStatus(201)
    const licenseId = entityId(courtesy)
    const locked = await client.delete(`/api/v1/books/${title.id}`).loginAs(admin)
    locked.assertStatus(409)
    locked.assertBodyContains({ code: 'BOOK_HAS_ACTIVE_LICENSES' })
    const licenses = await client.get('/api/v1/licenses').loginAs(support)
    licenses.assertStatus(200)
    licenses.assertBodyContains({
      data: [{ id: licenseId, book: { title: title.title }, account: { name: reader.fullName } }],
    })
    const revoked = await client.post(`/api/v1/licenses/${licenseId}/revoke`).loginAs(admin)
    revoked.assertStatus(200)
    const created = await client
      .post('/api/v1/orders')
      .loginAs(reader)
      .json({ bookIds: [title.id], paymentMethod: 'pix' })
    created.assertStatus(201)
    const id = entityId(created)
    const payment = await client
      .post(`/api/v1/orders/${id}/simulate-payment`)
      .loginAs(reader)
      .json({ outcome: 'approved' })
    payment.assertStatus(200)
    assert.lengthOf(await db.from('licenses').where('user_id', reader.id), 1)
    const purchaseLocked = await client.delete(`/api/v1/books/${title.id}`).loginAs(admin)
    purchaseLocked.assertStatus(409)
    purchaseLocked.assertBodyContains({ code: 'BOOK_HAS_ACTIVE_LICENSES' })
    const directRevoke = await client.post(`/api/v1/licenses/${licenseId}/revoke`).loginAs(admin)
    directRevoke.assertStatus(409)
    directRevoke.assertBodyContains({ code: 'PURCHASE_LICENSE_REQUIRES_REFUND' })
    const staffOrder = await client.get(`/api/v1/orders/${id}`).loginAs(support)
    staffOrder.assertStatus(200)
    staffOrder.assertBodyContains({
      data: { account: { name: reader.fullName }, items: [{ book: { title: title.title } }] },
    })
    const readerOrder = await client.get(`/api/v1/orders/${id}`).loginAs(reader)
    readerOrder.assertStatus(200)
    assert.notProperty(readerOrder.body().data, 'account')
    assert.notProperty(readerOrder.body().data.items[0], 'book')
    const denied = await client
      .post(`/api/v1/orders/${id}/refund`)
      .loginAs(reader)
      .json({ reason: 'Teste' })
    denied.assertStatus(403)
    const refunded = await client
      .post(`/api/v1/orders/${id}/refund`)
      .loginAs(support)
      .json({ reason: 'Reembolso de teste' })
    refunded.assertStatus(200)
    refunded.assertBodyContains({
      data: { status: 'refunded', refundReason: 'Reembolso de teste' },
    })
    const license = await db.from('licenses').where('id', licenseId).first()
    assert.equal(license.status, 'revoked')
    const library = await client.get('/api/v1/library').loginAs(reader)
    assert.isEmpty(library.body().data)

    const deleted = await client.delete(`/api/v1/books/${title.id}`).loginAs(admin)
    deleted.assertStatus(204)
    const history = await client.get(`/api/v1/orders/${id}`).loginAs(support)
    history.assertBodyContains({ data: { items: [{ book: { title: title.title, status: 'deleted' } }] } })
  })

  test('bloqueio de um livro pago suspende links sem apagar compra ou progresso', async ({
    client,
    assert,
  }) => {
    const [reader, admin, editor] = await Promise.all([user(), user('admin'), user('editor')])
    const title = await book()
    const otherTitle = await book()
    const url = `/api/v1/books/${title.id}`
    const accessUrl = `/api/v1/library/${title.id}/access`
    const order = await client.post('/api/v1/orders').loginAs(reader).json({
      bookIds: [title.id, otherTitle.id],
      paymentMethod: 'pix',
    })
    order.assertStatus(201)
    const orderId = entityId(order)
    const paid = await client
      .post(`/api/v1/orders/${orderId}/simulate-payment`)
      .loginAs(reader)
      .json({ outcome: 'approved' })
    paid.assertStatus(200)
    const progress = await client.put(`/api/v1/library/${title.id}/progress`).loginAs(reader).json({
      position: '12', percentage: 40, lastDevice: 'web',
    })
    progress.assertStatus(200)
    const signed = await client.post(accessUrl).loginAs(reader)
    signed.assertStatus(200)

    const denied = await client.post(`${url}/block-access`).loginAs(editor).json({ reason: 'Revisão' })
    denied.assertStatus(403)
    const blank = await client.post(`${url}/block-access`).loginAs(admin).json({ reason: '   ' })
    blank.assertStatus(422)
    const block = await client.post(`${url}/block-access`).loginAs(admin).json({ reason: 'Revisão' })
    block.assertStatus(200)
    block.assertBodyContains({ data: { status: 'unavailable', accessBlockReason: 'Revisão' } })
    const audit = await db.from('audit_logs').where({ entity_type: 'books', entity_id: title.id }).first()
    assert.equal(audit.user_id, admin.id)
    assert.equal(audit.new_values.accessBlockReason, 'Revisão')

    const catalog = await client.get(`/api/v1/catalog/books/${title.id}`)
    catalog.assertStatus(404)
    const library = await client.get(`/api/v1/library/${title.id}`).loginAs(reader)
    library.assertBodyContains({
      data: { book: { id: title.id, accessSuspended: true }, progress: { percentage: 40 } },
    })
    assert.notProperty(library.body().data.book, 'accessBlockReason')
    const newAccess = await client.post(accessUrl).loginAs(reader)
    newAccess.assertStatus(403)
    newAccess.assertBodyContains({ code: 'BOOK_ACCESS_SUSPENDED' })
    const { data: { url: signedUrl } } = signed.body() as { data: { url: string } }
    const previousLink = await client.get(signedUrl).loginAs(reader).header('Range', 'bytes=0-5')
    previousLink.assertStatus(403)
    previousLink.assertBodyContains({ code: 'BOOK_ACCESS_SUSPENDED' })
    const other = await client.post(`/api/v1/library/${otherTitle.id}/access`).loginAs(reader)
    other.assertStatus(200)
    const published = await client.patch(url).loginAs(editor).json({ status: 'published' })
    published.assertStatus(409)

    // Representa uma exclusão antiga com licença ativa que antecede o bloqueio no DELETE.
    await title.refresh()
    await title.merge({ deletedAt: DateTime.utc() }).save()
    const archive = await client.get('/api/v1/books?deleted=true').loginAs(editor)
    archive.assertStatus(200)
    assert.deepEqual(archive.body().data.map((entry: { id: number }) => entry.id), [title.id])
    const restored = await client.post(`${url}/restore`).loginAs(editor)
    restored.assertStatus(200)
    restored.assertBodyContains({
      data: { id: title.id, status: 'unavailable', accessBlockReason: 'Revisão' },
    })
    const stillBlocked = await client.post(accessUrl).loginAs(reader)
    stillBlocked.assertStatus(403)

    const unblocked = await client.post(`${url}/unblock-access`).loginAs(admin)
    unblocked.assertStatus(200)
    unblocked.assertBodyContains({ data: { status: 'unavailable', accessBlockReason: null } })
    const resumed = await client.post(accessUrl).loginAs(reader)
    resumed.assertStatus(200)
    resumed.assertBodyContains({ data: { progress: { percentage: 40 } } })
    const orderAfter = await client.get(`/api/v1/orders/${orderId}`).loginAs(reader)
    orderAfter.assertBodyContains({ data: { status: 'paid' } })
    assert.lengthOf(await db.from('licenses').where({ user_id: reader.id, status: 'active' }), 2)
  })

  test('acesso assinado exige token/licença, suporta Range e respeita revogação', async ({
    client,
    assert,
  }) => {
    const [reader, admin, other] = await Promise.all([user(), user('admin'), user()])
    const title = await book()
    const grant = await client
      .post('/api/v1/licenses/courtesy')
      .loginAs(admin)
      .json({ userId: reader.id, bookId: title.id })
    grant.assertStatus(201)
    const access = await client.post(`/api/v1/library/${title.id}/access`).loginAs(reader)
    access.assertStatus(200)
    const url = access.body().data.url
    assert.notInclude(url, title.ebookPath!)
    const unsigned = await client.get(`/api/v1/library/${title.id}/file`).loginAs(reader)
    unsigned.assertStatus(403)
    const noToken = await client.get(url)
    noToken.assertStatus(401)
    const copied = await client.get(url).loginAs(other)
    copied.assertStatus(403)
    const file = await client.get(url).loginAs(reader).header('Range', 'bytes=0-4')
    file.assertStatus(206)
    file.assertHeader('content-type', 'application/pdf')
    file.assertHeader('content-length', '5')
    const invalidRange = await client.get(url).loginAs(reader).header('Range', 'bytes=99999-')
    invalidRange.assertStatus(416)
    assert.match(invalidRange.header('content-range') ?? '', /^bytes \*\/[1-9]\d*$/)
    invalidRange.assertBodyContains({ code: 'RANGE_NOT_SATISFIABLE' })

    const missingStream = mock.method(drive.use('ebooks'), 'getStream', async () => {
      return new Readable({
        read() {
          this.destroy(Object.assign(new Error('arquivo removido'), { code: 'ENOENT' }))
        },
      })
    })
    try {
      const failedStream = await client.get(url).loginAs(reader).header('Range', 'bytes=0-4')
      failedStream.assertStatus(404)
      failedStream.assertHeaderMissing('content-range')
      failedStream.assertHeaderMissing('content-disposition')
      failedStream.assertBodyContains({ code: 'EBOOK_UNAVAILABLE' })
    } finally {
      missingStream.mock.restore()
    }

    await title.merge({ status: 'unavailable' }).save()
    const kept = await client.get(url).loginAs(reader)
    kept.assertStatus(200)
    const editor = await user('editor')
    const attemptedDelete = await client.delete(`/api/v1/books/${title.id}`).loginAs(editor)
    attemptedDelete.assertStatus(409)
    attemptedDelete.assertBodyContains({ code: 'BOOK_HAS_ACTIVE_LICENSES' })
    const afterAttempt = await client.get(url).loginAs(reader)
    afterAttempt.assertStatus(200)

    // Preserva a leitura de livros excluídos antes de existir o bloqueio.
    await title.merge({ deletedAt: DateTime.utc() }).save()
    const afterLegacyDelete = await client.get(url).loginAs(reader)
    afterLegacyDelete.assertStatus(200)
    const revoked = await client.post(`/api/v1/licenses/${entityId(grant)}/revoke`).loginAs(admin)
    revoked.assertStatus(200)
    const blocked = await client.get(url).loginAs(reader)
    blocked.assertStatus(403)
  })
})
