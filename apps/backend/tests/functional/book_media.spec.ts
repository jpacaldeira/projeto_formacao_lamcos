import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { strToU8, unzipSync, zipSync } from 'fflate'
import { test } from '@japa/runner'
import { truncateDatabase } from '../helpers/database.js'
import drive from '@adonisjs/drive/services/main'
import db from '@adonisjs/lucid/services/db'
import { ebookMaxSizeMb } from '#config/uploads'
import User from '#models/user'
import Book from '#models/book'
import Author from '#models/author'
import Category from '#models/category'

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ2QAAAAASUVORK5CYII=',
  'base64'
)
const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n')
// ZIP sintético com mimetype inicial sem compressão, sem documentos do usuário.
const epub = Buffer.from(
  'UEsDBBQAAAAAAHhxZl1vYassFAAAABQAAAAIAAAAbWltZXR5cGVhcHBsaWNhdGlvbi9lcHViK3ppcFBLAwQUAAAAAAB4cWZdlj53DdcAAADXAAAAFgAAAE1FVEEtSU5GL2NvbnRhaW5lci54bWw8P3htbCB2ZXJzaW9uPSIxLjAiPz48Y29udGFpbmVyIHhtbG5zPSJ1cm46b2FzaXM6bmFtZXM6dGM6b3BlbmRvY3VtZW50OnhtbG5zOmNvbnRhaW5lciIgdmVyc2lvbj0iMS4wIj48cm9vdGZpbGVzPjxyb290ZmlsZSBmdWxsLXBhdGg9InBhY2thZ2Uub3BmIiBtZWRpYS10eXBlPSJhcHBsaWNhdGlvbi9vZWJwcy1wYWNrYWdlK3htbCIvPjwvcm9vdGZpbGVzPjwvY29udGFpbmVyPlBLAwQUAAAAAAB4cWZdT7NynZAAAACQAAAACwAAAHBhY2thZ2Uub3BmPD94bWwgdmVyc2lvbj0iMS4wIj8+PHBhY2thZ2UgeG1sbnM9Imh0dHA6Ly93d3cuaWRwZi5vcmcvMjAwNy9vcGYiIHZlcnNpb249IjMuMCIgdW5pcXVlLWlkZW50aWZpZXI9ImlkIj48bWV0YWRhdGEvPjxtYW5pZmVzdC8+PHNwaW5lLz48L3BhY2thZ2U+UEsBAhQAFAAAAAAAeHFmXW9hqywUAAAAFAAAAAgAAAAAAAAAAAAAAIABAAAAAG1pbWV0eXBlUEsBAhQAFAAAAAAAeHFmXZY+dw3XAAAA1wAAABYAAAAAAAAAAAAAAIABOgAAAE1FVEEtSU5GL2NvbnRhaW5lci54bWxQSwECFAAUAAAAAAB4cWZdT7NynZAAAACQAAAACwAAAAAAAAAAAAAAgAFFAQAAcGFja2FnZS5vcGZQSwUGAAAAAAMAAwCzAAAA/gEAAAAA',
  'base64'
)

async function expectStatus(
  request: PromiseLike<{ assertStatus: (status: number) => void }>,
  status: number
) {
  const response = await request
  response.assertStatus(status)
}

async function diskKeys(disk: { listAll: () => Promise<{ objects: Iterable<unknown> }> }) {
  const files = await disk.listAll()
  return [...files.objects]
}

async function fixtures(role: User['role'] = 'editor') {
  const user = await User.create({
    fullName: 'Teste de upload',
    email: `${randomUUID()}@livraria.test`,
    password: 'SenhaTeste123!',
    role,
    isActive: true,
  })
  const book = await Book.create({
    title: 'Livro com arquivos',
    synopsis: 'Sinopse',
    language: 'pt-BR',
    pageCount: 10,
    publicationYear: 2026,
    publisher: 'Editora',
    price: '10.00',
    status: 'draft',
  })
  return { user, book, url: `/api/v1/books/${book.id}` }
}

test.group('Arquivos de livros | API', (group) => {
  group.each.setup(() => truncateDatabase())

  test('inspeciona o PDF e grava a contagem real no envio do e-book', async ({
    client,
    assert,
  }) => {
    using disk = drive.fake('ebooks')
    const { user, book, url } = await fixtures()
    const file = await readFile(
      new URL('../../database/fixtures/public-domain/orelha-dp-alienista.pdf', import.meta.url)
    )
    const request = () =>
      client
        .post('/api/v1/books/ebook-metadata')
        .file('ebook', file, { filename: 'alienista.pdf', contentType: 'application/pdf' })
    await expectStatus(request(), 401)
    const result = await request().loginAs(user)
    result.assertStatus(200)
    result.assertBodyContains({ data: { format: 'pdf', pageCount: 72, title: 'O Alienista' } })
    assert.deepEqual(await diskKeys(disk), [])
    const uploaded = await client
      .post(`${url}/ebook`)
      .loginAs(user)
      .file('ebook', file, { filename: 'alienista.pdf', contentType: 'application/pdf' })
    uploaded.assertStatus(200)
    uploaded.assertBodyContains({ data: { pageCount: 72, hasEbook: true } })
    await book.refresh()
    assert.equal(book.pageCount, 72)
  })

  test('lê a contagem do NCX e só seleciona uma autoria inequívoca', async ({ client, assert }) => {
    const { user } = await fixtures()
    const match = await Author.create({ name: 'Júlia Lopes de Almeida' })
    await Author.create({ name: 'João Dias' })
    await Author.create({ name: 'João Dias' })
    const entries = unzipSync(epub)
    const file = Buffer.from(zipSync({
      mimetype: [entries.mimetype, { level: 0 }],
      'META-INF/container.xml': entries['META-INF/container.xml'],
      'package.opf': strToU8(`<package xmlns="http://www.idpf.org/2007/opf">
        <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
          <dc:title>Livro</dc:title><dc:creator>Almeida, Julia Lopes de</dc:creator>
          <dc:creator>João Dias</dc:creator><dc:creator>Nome novo</dc:creator>
        </metadata>
        <manifest>
          <item id="nav" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/>
          <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
        </manifest>
        <spine toc="ncx"/>
      </package>`),
      'nav.xhtml': strToU8('<html xmlns="http://www.w3.org/1999/xhtml"><body><nav/></body></html>'),
      'toc.ncx': strToU8('<ncx><head><meta name="dtb:totalPageCount" content="95"/></head></ncx>'),
    }))
    const result = await client
      .post('/api/v1/books/ebook-metadata')
      .loginAs(user)
      .file('ebook', file, { filename: 'livro.epub', contentType: 'application/epub+zip' })
    result.assertStatus(200)
    result.assertBodyContains({ data: {
      pageCount: 95,
      matchedAuthors: [{ id: match.id, name: 'Júlia Lopes de Almeida' }],
      unresolvedAuthors: ['João Dias', 'Nome novo'],
    } })
    assert.lengthOf(result.body().data.matchedAuthors, 1)
  })

  test('identifica EPUB fluido sem inventar a quantidade de páginas', async ({
    client,
    assert,
  }) => {
    const { user } = await fixtures()
    const file = await readFile(
      new URL('../../database/fixtures/public-domain/orelha-dp-falencia.epub', import.meta.url)
    )
    const result = await client
      .post('/api/v1/books/ebook-metadata')
      .loginAs(user)
      .file('ebook', file, { filename: 'falencia.epub', contentType: 'application/epub+zip' })
    result.assertStatus(200)
    result.assertBodyContains({ data: { format: 'epub', title: 'A Falência' } })
    assert.notProperty(result.body().data, 'pageCount')
  })

  test('aceita EPUB e limpa formato pré-selecionado ao remover sem arquivo', async ({
    client,
    assert,
  }) => {
    using disk = drive.fake('ebooks')
    const { user, book, url } = await fixtures()
    await book.merge({ format: 'pdf' }).save()
    await expectStatus(client.delete(`${url}/ebook`).loginAs(user), 200)
    await book.refresh()
    assert.isNull(book.format)
    const uploaded = await client
      .post(`${url}/ebook`)
      .loginAs(user)
      .file('ebook', epub, { filename: 'livro.epub', contentType: 'application/epub+zip' })
    uploaded.assertStatus(200)
    uploaded.assertBodyContains({ data: { hasEbook: true, format: 'epub' } })
    await book.refresh()
    disk.assertExists(book.ebookPath!)
  })

  test('expõe o limite para editores e aceita um PDF exatamente no tamanho configurado', async ({
    client,
  }) => {
    using disk = drive.fake('ebooks')
    const { user, book, url } = await fixtures()
    await expectStatus(client.get('/api/v1/books/upload-limits'), 401)
    const limits = await client.get('/api/v1/books/upload-limits').loginAs(user)
    limits.assertStatus(200)
    limits.assertBodyContains({ data: { ebookMaxSizeMb } })

    const file = Buffer.alloc(ebookMaxSizeMb * 1024 * 1024, 0x20)
    pdf.copy(file)
    await expectStatus(
      client.post(`${url}/ebook`).loginAs(user).file('ebook', file, { filename: 'livro.pdf' }),
      200
    )
    await book.refresh()
    disk.assertExists(book.ebookPath!)
  })

  test('capa enviada é pública e entregue com tipo de imagem', async ({ client, assert }) => {
    const { user, book, url } = await fixtures()
    const disk = drive.use('bookCovers')
    let key: string | null = null
    try {
      const uploaded = await client
        .post(`${url}/cover`)
        .loginAs(user)
        .file('cover', png, { filename: 'capa.png' })
      uploaded.assertStatus(200)
      await book.refresh()
      key = book.coverPath
      const coverUrl = uploaded.body().data.coverUrl
      assert.isString(coverUrl)
      const image = await client.get(coverUrl!)
      image.assertStatus(200)
      image.assertHeader('content-type', 'image/png')
      image.assertHeader('content-length', String(png.length))
      assert.notProperty(uploaded.body().data, 'coverPath')
    } finally {
      if (key && (await disk.exists(key))) await disk.delete(key)
    }
  })

  test('exige token e perfil de catálogo para enviar/remover arquivos', async ({ client }) => {
    const { user, url } = await fixtures('reader')
    for (const kind of ['cover', 'ebook']) {
      await expectStatus(client.post(`${url}/${kind}`), 401)
      await expectStatus(client.delete(`${url}/${kind}`), 401)
      await expectStatus(client.post(`${url}/${kind}`).loginAs(user), 403)
      await expectStatus(client.delete(`${url}/${kind}`).loginAs(user), 403)
    }
  })

  test('envia, substitui e remove capa com auditoria e limpeza', async ({ client, assert }) => {
    using disk = drive.fake('bookCovers')
    const { user, book, url } = await fixtures()
    const upload = () =>
      client
        .post(`${url}/cover`)
        .loginAs(user)
        .file('cover', png, { filename: 'capa.png', contentType: 'image/png' })
    const first = await upload()
    first.assertStatus(200)
    assert.isString(first.body().data.coverUrl)
    assert.notProperty(first.body().data, 'coverPath')
    await book.refresh()
    const old = book.coverPath!
    disk.assertExists(old)
    await expectStatus(upload(), 200)
    await book.refresh()
    disk.assertMissing(old)
    disk.assertExists(book.coverPath!)
    const last = book.coverPath!
    const removed = await client.delete(`${url}/cover`).loginAs(user)
    removed.assertStatus(200)
    assert.isNull(removed.body().data.coverUrl)
    disk.assertMissing(last)
    assert.lengthOf(await db.from('audit_logs').where('entity_id', book.id), 3)
  })

  test('e-book fica privado e seu formato vem do arquivo; remover limpa formato', async ({
    client,
    assert,
  }) => {
    using disk = drive.fake('ebooks')
    const { user, book, url } = await fixtures()
    const uploaded = await client
      .post(`${url}/ebook`)
      .loginAs(user)
      .file('ebook', pdf, { filename: 'livro.pdf', contentType: 'application/pdf' })
    uploaded.assertStatus(200)
    uploaded.assertBodyContains({ data: { hasEbook: true, format: 'pdf' } })
    assert.notProperty(uploaded.body().data, 'ebookPath')
    assert.notProperty(uploaded.body().data, 'ebookUrl')
    await book.refresh()
    const old = book.ebookPath!
    disk.assertExists(old)
    await expectStatus(client.get(`/uploads/ebooks/${old}`), 404)
    const mismatch = await client.patch(url).loginAs(user).json({ format: 'epub' })
    mismatch.assertStatus(422)
    await expectStatus(
      client.post(`${url}/ebook`).loginAs(user).file('ebook', pdf, { filename: 'novo.pdf' }),
      200
    )
    await book.refresh()
    disk.assertMissing(old)
    const last = book.ebookPath!
    const removed = await client.delete(`${url}/ebook`).loginAs(user)
    removed.assertStatus(200)
    removed.assertBodyContains({ data: { hasEbook: false, format: null } })
    disk.assertMissing(last)
  })

  test('rejeita arquivos ausentes, falsificados e acima dos limites sem alterar o livro', async ({
    client,
    assert,
  }) => {
    using covers = drive.fake('bookCovers')
    using ebooks = drive.fake('ebooks')
    const { user, book, url } = await fixtures()
    for (const kind of ['cover', 'ebook']) {
      await expectStatus(client.post(`${url}/${kind}`).loginAs(user), 422)
    }
    for (const [kind, body, filename] of [
      ['cover', Buffer.from('<svg></svg>'), 'capa.png'],
      ['cover', Buffer.concat([png, Buffer.alloc(2 * 1024 * 1024)]), 'grande.png'],
      ['ebook', Buffer.from('nao e pdf'), 'falso.pdf'],
      ['ebook', Buffer.from('PK arquivo invalido'), 'falso.epub'],
      ['ebook', Buffer.concat([pdf, Buffer.alloc(ebookMaxSizeMb * 1024 * 1024)]), 'grande.pdf'],
    ] as const) {
      const response = await client
        .post(`${url}/${kind}`)
        .loginAs(user)
        .file(kind, body, { filename })
      response.assertStatus(422)
    }
    await book.refresh()
    assert.isNull(book.coverPath)
    assert.isNull(book.ebookPath)
    assert.isEmpty(await diskKeys(covers))
    assert.isEmpty(await diskKeys(ebooks))
    assert.isEmpty(await db.from('audit_logs'))
  })

  test('livro publicado aceita troca mas bloqueia remoção até mudar status', async ({
    client,
    assert,
  }) => {
    using covers = drive.fake('bookCovers')
    using ebooks = drive.fake('ebooks')
    const { user, book, url } = await fixtures()
    const author = await Author.create({ name: 'Autor' })
    const category = await Category.create({
      name: 'Categoria',
      slug: 'categoria',
      displayOrder: 0,
    })
    await expectStatus(
      client
        .patch(url)
        .loginAs(user)
        .json({ authorIds: [author.id], categoryIds: [category.id] }),
      200
    )
    await expectStatus(
      client.post(`${url}/cover`).loginAs(user).file('cover', png, { filename: 'capa.png' }),
      200
    )
    await expectStatus(
      client.post(`${url}/ebook`).loginAs(user).file('ebook', pdf, { filename: 'livro.pdf' }),
      200
    )
    await expectStatus(client.patch(url).loginAs(user).json({ status: 'published' }), 200)
    await expectStatus(
      client.post(`${url}/cover`).loginAs(user).file('cover', png, { filename: 'outra.png' }),
      200
    )
    for (const kind of ['cover', 'ebook']) {
      const response = await client.delete(`${url}/${kind}`).loginAs(user)
      response.assertStatus(422)
      response.assertBodyContains({ code: 'BOOK_PUBLICATION_INCOMPLETE' })
    }
    await book.refresh()
    covers.assertExists(book.coverPath!)
    ebooks.assertExists(book.ebookPath!)
    assert.equal(book.status, 'published')
    await expectStatus(client.patch(url).loginAs(user).json({ status: 'draft' }), 200)
    await expectStatus(client.delete(`${url}/ebook`).loginAs(user), 200)
  })

  test('falha de auditoria preserva arquivo antigo e remove upload novo', async ({
    client,
    assert,
  }) => {
    using disk = drive.fake('ebooks')
    const { user, book, url } = await fixtures()
    await expectStatus(
      client.post(`${url}/ebook`).loginAs(user).file('ebook', pdf, { filename: 'original.pdf' }),
      200
    )
    await book.refresh()
    const original = book.ebookPath!
    await db.rawQuery(
      "ALTER TABLE audit_logs ADD CONSTRAINT test_media_audit CHECK (action <> 'update') NOT VALID"
    )
    try {
      await expectStatus(
        client.post(`${url}/ebook`).loginAs(user).file('ebook', pdf, { filename: 'novo.pdf' }),
        500
      )
      await book.refresh()
      assert.equal(book.ebookPath, original)
      disk.assertExists(original)
      assert.lengthOf(await diskKeys(disk), 1)
    } finally {
      await db.rawQuery('ALTER TABLE audit_logs DROP CONSTRAINT test_media_audit')
    }
  })

  test('livros inexistentes ou excluídos não aceitam uploads', async ({ client }) => {
    const { user, url } = await fixtures()
    await expectStatus(client.delete(url).loginAs(user), 204)
    for (const kind of ['cover', 'ebook']) {
      await expectStatus(
        client
          .post(`${url}/${kind}`)
          .loginAs(user)
          .file(kind, kind === 'cover' ? png : pdf, {
            filename: kind === 'cover' ? 'capa.png' : 'livro.pdf',
          }),
        404
      )
      await expectStatus(client.delete(`${url}/${kind}`).loginAs(user), 404)
    }
  })
})
