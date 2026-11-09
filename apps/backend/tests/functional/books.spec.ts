import { randomUUID } from 'node:crypto'
import { rejects } from 'node:assert/strict'
import { test } from '@japa/runner'
import User from '#models/user'
import Author from '#models/author'
import Category from '#models/category'
import Book from '#models/book'
import type { BookResource } from '#transformers/book_transformer'
import db from '@adonisjs/lucid/services/db'
import testUtils from '@adonisjs/core/services/test_utils'

const baseUrl: string = '/api/v1/books'
const payload = {
  title: 'Livro de teste',
  synopsis: 'Uma sinopse para testar o catálogo.',
  language: 'pt-BR',
  pageCount: 120,
  publicationYear: 2026,
  publisher: 'Editora de teste',
  price: 39.9,
  status: 'draft' as const,
}

async function createUser(role: User['role'] = 'editor') {
  return User.create({
    fullName: 'Pessoa de teste',
    email: `${randomUUID()}@livraria.test`,
    password: 'SenhaLivros123!',
    role,
    isActive: true,
  })
}

async function createRelations() {
  const author = await Author.create({ name: 'Autor de teste' })
  const category = await Category.create({
    name: 'Categoria de teste',
    slug: 'categoria-teste',
    displayOrder: 0,
  })
  return { author, category }
}

async function createDraft(overrides: Partial<Book> = {}) {
  return Book.create({ ...payload, price: '39.90', ...overrides })
}

function bookPayload(response: { body: () => unknown }) {
  return (response.body() as { data: BookResource }).data
}

function bookPage(response: { body: () => unknown }) {
  return (response.body() as { data: BookResource[] }).data
}

test.group('Livros | API', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('exige autenticação para acessar livros', async ({ client }) => {
    const response = await client.get(baseUrl)
    response.assertStatus(401)
  })

  test('leitor não pode listar o catálogo administrativo', async ({ client }) => {
    const user = await createUser('reader')
    const response = await client.get(baseUrl).loginAs(user)
    response.assertStatus(403)
  })

  test('editor cadastra rascunho e registra auditoria', async ({ client, assert }) => {
    const user = await createUser()
    const response = await client.post(baseUrl).loginAs(user).json(payload)
    response.assertStatus(201)
    response.assertBodyContains({ data: { title: 'Livro de teste', price: 39.9, status: 'draft' } })
    const id = bookPayload(response).id
    const book = await db.from('books').where('id', id).first()
    assert.equal(book.price, '39.90')
    const audit = await db.from('audit_logs').where({ entity_type: 'books', entity_id: id }).first()
    assert.equal(audit.user_id, user.id)
    assert.equal(audit.action, 'create')
    assert.isNull(audit.old_values)
    assert.equal(audit.new_values.title, 'Livro de teste')
  })

  test('admin consulta, filtra e pagina livros sem repetir resultados por vínculo', async ({
    client,
    assert,
  }) => {
    const user = await createUser('admin')
    const { author, category } = await createRelations()
    const first = await createDraft({ title: 'Ana 100%', isbn: '9780000000001', format: 'epub' })
    await createDraft({ title: 'Zélia', status: 'unavailable' })
    await db.insertQuery().table('author_book').insert({ author_id: author.id, book_id: first.id })
    await db
      .insertQuery()
      .table('category_book')
      .insert({ category_id: category.id, book_id: first.id })

    const page = await client.get(baseUrl).loginAs(user).qs({ page: 1, perPage: 1 })
    page.assertStatus(200)
    page.assertBodyContains({
      data: [{ title: 'Ana 100%' }],
      metadata: { total: 2, perPage: 1, lastPage: 2 },
    })
    const filtered = await client
      .get(baseUrl)
      .loginAs(user)
      .qs({ authorId: author.id, categoryId: category.id, format: 'epub', status: 'draft' })
    filtered.assertStatus(200)
    assert.lengthOf(bookPage(filtered), 1)
    assert.equal(bookPage(filtered)[0].id, first.id)
    const literal = await client.get(baseUrl).loginAs(user).qs({ search: '%' })
    assert.lengthOf(bookPage(literal), 1)
    assert.equal(bookPage(literal)[0].title, 'Ana 100%')
    const isbn = await client.get(baseUrl).loginAs(user).qs({ search: '9780000000001' })
    assert.equal(bookPage(isbn)[0].id, first.id)
    const invalidPage = await client.get(baseUrl).loginAs(user).qs({ perPage: 101 })
    invalidPage.assertStatus(422)
  })

  test('leitor e atendimento não podem escrever, consultar ou excluir livros', async ({
    client,
  }) => {
    const book = await createDraft()
    for (const role of ['reader', 'support'] as const) {
      const user = await createUser(role)
      const requests = [
        client.get(`${baseUrl}/${book.id}`).loginAs(user),
        client.post(baseUrl).loginAs(user).json(payload),
        client.patch(`${baseUrl}/${book.id}`).loginAs(user).json({ title: 'Mudança' }),
        client.delete(`${baseUrl}/${book.id}`).loginAs(user),
      ]
      for (const request of requests) {
        const response = await request
        response.assertStatus(403)
      }
    }
  })

  test('cadastro descarta campos internos e não expõe caminhos nem avaliação', async ({
    client,
    assert,
  }) => {
    const user = await createUser()
    const response = await client
      .post(baseUrl)
      .loginAs(user)
      .json({
        ...payload,
        id: 99999,
        coverPath: 'capa.jpg',
        ebookPath: 'privado.epub',
        averageRating: 5,
        deletedAt: '2026-01-01',
      })
    response.assertStatus(201)
    const result = bookPayload(response)
    for (const field of ['coverPath', 'ebookPath', 'deletedAt']) assert.notProperty(result, field)
    assert.isNull(result.averageRating)
    assert.notEqual(result.id, 99999)
    const book = await Book.findOrFail(result.id)
    assert.isNull(book.coverPath)
    assert.isNull(book.ebookPath)
    assert.isNull(book.averageRating)
    assert.isNull(book.deletedAt)
  })

  test('rejeita nulos em campos obrigatórios, preços inválidos e PATCH vazio', async ({
    client,
    assert,
  }) => {
    const user = await createUser()
    for (const change of [
      { title: null },
      { pageCount: 0 },
      { publicationYear: 0 },
      { price: -0.01 },
      { price: 1.234 },
      { promoPrice: 39.9 },
      { promoPrice: -1 },
    ]) {
      const response = await client
        .post(baseUrl)
        .loginAs(user)
        .json({ ...payload, ...change })
      response.assertStatus(422)
    }
    assert.lengthOf(await Book.all(), 0)
    assert.lengthOf(await db.from('audit_logs'), 0)
    const book = await createDraft()
    for (const change of [{}, { title: null }, { status: null }, { authorIds: null }]) {
      const response = await client.patch(`${baseUrl}/${book.id}`).loginAs(user).json(change)
      response.assertStatus(422)
    }
  })

  test('ISBN é opcional, único quando preenchido e reservado após exclusão lógica', async ({
    client,
  }) => {
    const user = await createUser()
    const book = await createDraft({ isbn: '9780000000001' })
    for (const isbn of [null, null]) {
      const response = await client
        .post(baseUrl)
        .loginAs(user)
        .json({ ...payload, isbn })
      response.assertStatus(201)
    }
    const duplicate = await client
      .post(baseUrl)
      .loginAs(user)
      .json({ ...payload, isbn: '9780000000001' })
    duplicate.assertStatus(409)
    duplicate.assertBodyContains({ code: 'BOOK_ISBN_CONFLICT' })
    const removed = await client.delete(`${baseUrl}/${book.id}`).loginAs(user)
    removed.assertStatus(204)
    const reserved = await client
      .post(baseUrl)
      .loginAs(user)
      .json({ ...payload, isbn: '9780000000001' })
    reserved.assertStatus(409)
  })

  test('PATCH preserva vínculos omitidos e substitui apenas as listas enviadas', async ({
    client,
    assert,
  }) => {
    const user = await createUser()
    const { author, category } = await createRelations()
    const created = await client
      .post(baseUrl)
      .loginAs(user)
      .json({ ...payload, authorIds: [author.id], categoryIds: [category.id], promoPrice: 20 })
    created.assertStatus(201)
    const id = bookPayload(created).id
    const renamed = await client
      .patch(`${baseUrl}/${id}`)
      .loginAs(user)
      .json({ title: 'Livro editado' })
    renamed.assertStatus(200)
    assert.deepEqual(bookPayload(renamed).authorIds, [author.id])
    assert.deepEqual(bookPayload(renamed).categoryIds, [category.id])
    const lowered = await client.patch(`${baseUrl}/${id}`).loginAs(user).json({ price: 10 })
    lowered.assertStatus(422)
    const cleared = await client
      .patch(`${baseUrl}/${id}`)
      .loginAs(user)
      .json({ authorIds: [], promoPrice: null })
    cleared.assertStatus(200)
    assert.deepEqual(bookPayload(cleared).authorIds, [])
    assert.deepEqual(bookPayload(cleared).categoryIds, [category.id])
    assert.isNull(bookPayload(cleared).promoPrice)
    const audits = await db
      .from('audit_logs')
      .where({ entity_type: 'books', entity_id: id })
      .orderBy('id')
    assert.lengthOf(audits, 3)
    assert.equal(audits[1].old_values.title, 'Livro de teste')
    assert.equal(audits[1].new_values.title, 'Livro editado')
    assert.deepEqual(audits[2].old_values.authorIds, [author.id])
    assert.deepEqual(audits[2].new_values.authorIds, [])
  })

  test('IDs inexistentes não deixam livro, vínculos ou auditoria parcial', async ({
    client,
    assert,
  }) => {
    const user = await createUser()
    const { author } = await createRelations()
    const response = await client
      .post(baseUrl)
      .loginAs(user)
      .json({ ...payload, authorIds: [author.id], categoryIds: [2147483647] })
    response.assertStatus(422)
    response.assertBodyContains({ code: 'BOOK_RELATION_NOT_FOUND' })
    assert.lengthOf(await Book.all(), 0)
    assert.lengthOf(await db.from('author_book'), 0)
    assert.lengthOf(await db.from('audit_logs'), 0)
  })

  test('IDs textuais ou repetidos nas listas retornam 422 em vez de falha de pivô', async ({
    client,
    assert,
  }) => {
    const user = await createUser()
    const { author, category } = await createRelations()
    for (const changes of [
      { authorIds: [author.id, String(author.id)] },
      { categoryIds: [category.id, String(category.id)] },
      { authorIds: [String(author.id)] },
      { categoryIds: [category.id, category.id] },
    ]) {
      const response = await client
        .post(baseUrl)
        .loginAs(user)
        .json({ ...payload, ...changes })
      response.assertStatus(422)
    }
    assert.lengthOf(await Book.all(), 0)
    assert.lengthOf(await db.from('audit_logs'), 0)
  })

  test('impede publicação de livro sem mídia e sem vínculos', async ({ client, assert }) => {
    const user = await createUser()
    const create = await client
      .post(baseUrl)
      .loginAs(user)
      .json({ ...payload, status: 'published' })
    create.assertStatus(422)
    create.assertBodyContains({ code: 'BOOK_PUBLICATION_INCOMPLETE' })
    assert.lengthOf(await Book.all(), 0)
    const book = await createDraft()
    const update = await client
      .patch(`${baseUrl}/${book.id}`)
      .loginAs(user)
      .json({ status: 'published' })
    update.assertStatus(422)
    const unchanged = await Book.findOrFail(book.id)
    assert.equal(unchanged.status, 'draft')
    assert.lengthOf(await db.from('audit_logs'), 0)
  })

  test('publica somente com todos os requisitos e protege edição parcial de publicado', async ({
    client,
    assert,
  }) => {
    const user = await createUser()
    const { author, category } = await createRelations()
    const book = await createDraft({
      coverPath: 'books/capa.jpg',
      ebookPath: 'private/livro.epub',
      format: 'epub',
    })
    const missing = await client
      .patch(`${baseUrl}/${book.id}`)
      .loginAs(user)
      .json({ status: 'published', authorIds: [author.id] })
    missing.assertStatus(422)
    assert.lengthOf(await db.from('author_book'), 0)
    const published = await client
      .patch(`${baseUrl}/${book.id}`)
      .loginAs(user)
      .json({ status: 'published', authorIds: [author.id], categoryIds: [category.id] })
    published.assertStatus(200)
    assert.equal(bookPayload(published).status, 'published')
    for (const change of [{ authorIds: [] }, { categoryIds: [] }, { format: null }]) {
      const response = await client.patch(`${baseUrl}/${book.id}`).loginAs(user).json(change)
      response.assertStatus(422)
    }
    const demoted = await client
      .patch(`${baseUrl}/${book.id}`)
      .loginAs(user)
      .json({ status: 'draft', authorIds: [], categoryIds: [] })
    demoted.assertStatus(200)
    assert.deepEqual(bookPayload(demoted).authorIds, [])
    assert.equal(bookPayload(demoted).status, 'draft')
  })

  test('soft delete esconde o livro das rotas e preserva vínculos e auditoria', async ({
    client,
    assert,
  }) => {
    const user = await createUser()
    const { author, category } = await createRelations()
    const created = await client
      .post(baseUrl)
      .loginAs(user)
      .json({ ...payload, authorIds: [author.id], categoryIds: [category.id] })
    created.assertStatus(201)
    const id = bookPayload(created).id
    const deleted = await client.delete(`${baseUrl}/${id}`).loginAs(user)
    deleted.assertStatus(204)
    const list = await client.get(baseUrl).loginAs(user)
    assert.lengthOf(bookPage(list), 0)
    for (const request of [
      client.get(`${baseUrl}/${id}`).loginAs(user),
      client.patch(`${baseUrl}/${id}`).loginAs(user).json({ title: 'Tentativa' }),
      client.delete(`${baseUrl}/${id}`).loginAs(user),
    ]) {
      const response = await request
      response.assertStatus(404)
    }
    const removed = await Book.findOrFail(id)
    assert.isNotNull(removed.deletedAt)
    assert.lengthOf(await db.from('author_book').where('book_id', id), 1)
    assert.lengthOf(await db.from('category_book').where('book_id', id), 1)
    const audit = await db
      .from('audit_logs')
      .where({ entity_type: 'books', entity_id: id, action: 'delete' })
      .first()
    assert.deepEqual(audit.old_values.authorIds, [author.id])
    assert.isNull(audit.new_values)
  })

  test('autor e categoria vinculados a livro retornam 409 na exclusão', async ({ client }) => {
    const user = await createUser()
    const { author, category } = await createRelations()
    const created = await client
      .post(baseUrl)
      .loginAs(user)
      .json({ ...payload, authorIds: [author.id], categoryIds: [category.id] })
    created.assertStatus(201)
    const authorDelete = await client.delete(`/api/v1/authors/${author.id}`).loginAs(user)
    authorDelete.assertStatus(409)
    const categoryDelete = await client.delete(`/api/v1/categories/${category.id}`).loginAs(user)
    categoryDelete.assertStatus(409)
    categoryDelete.assertBodyContains({ code: 'CATEGORY_HAS_BOOKS' })
  })

  test('banco rejeita preços, páginas e anos inválidos mesmo sem passar pelo validator', async () => {
    for (const change of [
      { price: '-0.01' },
      { promoPrice: '39.90' },
      { promoPrice: '-0.01' },
      { pageCount: 0 },
      { publicationYear: 0 },
    ]) {
      await rejects(
        () => createDraft(change),
        (error: Error & { code?: string }) => error.code === '23514'
      )
    }
  })

  test('API e banco rejeitam status, formato e perfil fora das opções permitidas', async ({
    client,
  }) => {
    const user = await createUser()
    for (const change of [{ status: 'invalid' }, { format: 'mobi' }]) {
      const response = await client
        .post(baseUrl)
        .loginAs(user)
        .json({ ...payload, ...change })
      response.assertStatus(422)
    }

    const book = await createDraft()
    for (const change of [{ status: 'invalid' }, { format: 'mobi' }]) {
      await rejects(
        () => db.from('books').where('id', book.id).update(change),
        (error: Error & { code?: string }) => error.code === '23514'
      )
    }
    await rejects(
      () => db.from('users').where('id', user.id).update({ role: 'superadmin' }),
      (error: Error & { code?: string }) => error.code === '23514'
    )
  })

  test('falha de auditoria reverte livro e ambas as pivôs', async ({ client, assert }) => {
    const user = await createUser()
    const { author, category } = await createRelations()
    await db.rawQuery(
      "CREATE FUNCTION test_reject_book_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'test audit failure'; END; $$"
    )
    try {
      await db.rawQuery(
        "CREATE TRIGGER test_reject_book_audit BEFORE INSERT ON audit_logs FOR EACH ROW WHEN (NEW.entity_type = 'books') EXECUTE FUNCTION test_reject_book_audit()"
      )
      const response = await client
        .post(baseUrl)
        .loginAs(user)
        .json({ ...payload, authorIds: [author.id], categoryIds: [category.id] })
      response.assertStatus(500)
      assert.lengthOf(await Book.all(), 0)
      assert.lengthOf(await db.from('author_book'), 0)
      assert.lengthOf(await db.from('category_book'), 0)
      assert.lengthOf(await db.from('audit_logs'), 0)
    } finally {
      await db.rawQuery('DROP TRIGGER IF EXISTS test_reject_book_audit ON audit_logs')
      await db.rawQuery('DROP FUNCTION test_reject_book_audit()')
    }
  })
})
