import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import drive from '@adonisjs/drive/services/main'
import type { QueryClientContract } from '@adonisjs/lucid/types/database'
import type { Infer } from '@vinejs/vine/types'
import Book from '#models/book'
import License from '#models/license'
import { CommerceError } from '#exceptions/commerce_error'
import { recordAudit } from '#services/audit_service'
import type { BookRelations } from '#transformers/book_transformer'
import type { createBookValidator, updateBookValidator } from '#validators/book'

export type CreateBookData = Infer<typeof createBookValidator>
export type UpdateBookData = Infer<typeof updateBookValidator>
export type BookRelationField = 'authorIds' | 'categoryIds'

export class BookMediaError extends Error {
  readonly code = 'BOOK_FORMAT_MANAGED_BY_FILE'

  constructor() {
    super('O formato é definido pelo e-book enviado. Envie outro arquivo para alterá-lo.')
    this.name = 'BookMediaError'
  }
}

export class BookRelationsError extends Error {
  readonly code = 'BOOK_RELATION_NOT_FOUND'

  constructor(
    readonly field: BookRelationField,
    readonly missingIds: number[]
  ) {
    super(`Um ou mais IDs enviados em ${field} não existem.`)
    this.name = 'BookRelationsError'
  }
}

export class BookPromoPriceError extends Error {
  readonly code = 'INVALID_PROMO_PRICE'

  constructor() {
    super('O preço promocional deve ser menor que o preço normal.')
    this.name = 'BookPromoPriceError'
  }
}

export class BookPublicationError extends Error {
  readonly code = 'BOOK_PUBLICATION_INCOMPLETE'

  constructor(readonly missingFields: string[]) {
    super('Para publicar, o livro precisa de capa, e-book com formato, autor e categoria.')
    this.name = 'BookPublicationError'
  }
}

async function loadRelationIds(client: QueryClientContract, bookIds: number[]) {
  const relations = new Map<number, BookRelations>(
    bookIds.map((id) => [id, { authorIds: [], categoryIds: [], authors: [], categories: [] }])
  )
  if (bookIds.length === 0) return relations

  const authors = await client
    .from('author_book')
    .join('authors', 'authors.id', 'author_book.author_id')
    .whereIn('book_id', bookIds)
    .select('book_id', 'author_id', 'authors.name', 'authors.photo_path')
    .orderBy('author_id', 'asc')
  const categories = await client
    .from('category_book')
    .join('categories', 'categories.id', 'category_book.category_id')
    .whereIn('book_id', bookIds)
    .select('book_id', 'category_id', 'categories.name')
    .orderBy('category_id', 'asc')

  // Two batched database queries regardless of the number of books.
  const photoUrls = new Map<string, string>()
  for (const row of authors) {
    if (row.photo_path && !photoUrls.has(row.photo_path))
      photoUrls.set(row.photo_path, await drive.use('authors').getUrl(row.photo_path))
    const relation = relations.get(Number(row.book_id))!
    relation.authorIds.push(Number(row.author_id))
    relation.authors!.push({
      id: Number(row.author_id),
      name: row.name,
      photoUrl: row.photo_path ? photoUrls.get(row.photo_path)! : null,
    })
  }
  for (const row of categories) {
    const relation = relations.get(Number(row.book_id))!
    relation.categoryIds.push(Number(row.category_id))
    relation.categories!.push({ id: Number(row.category_id), name: row.name })
  }

  return relations
}

async function assertIdsExist(
  client: QueryClientContract,
  table: 'authors' | 'categories',
  ids: number[],
  field: BookRelationField
) {
  if (ids.length === 0) return
  const rows = await client.from(table).whereIn('id', ids).select('id')
  const existing = new Set(rows.map((row) => Number(row.id)))
  const missing = ids.filter((id) => !existing.has(id))
  if (missing.length) throw new BookRelationsError(field, missing)
}

async function replaceRelation(
  client: QueryClientContract,
  table: 'author_book' | 'category_book',
  idColumn: 'author_id' | 'category_id',
  bookId: number,
  ids: number[]
) {
  await client.from(table).where('book_id', bookId).delete()
  if (ids.length === 0) return

  await client
    .insertQuery()
    .table(table)
    .insert(ids.map((id) => ({ book_id: bookId, [idColumn]: id })))
}

function auditValues(book: Book, relations: BookRelations): Record<string, unknown> {
  return {
    ...(book.toJSON() as Record<string, unknown>),
    authorIds: relations.authorIds,
    categoryIds: relations.categoryIds,
  }
}

function availabilityValues(book: Book) {
  return {
    status: book.status,
    deletedAt: book.deletedAt?.toISO() ?? null,
    accessBlockReason: book.accessBlockReason,
  }
}

function assertPromoPrice(price: number, promoPrice: number | null) {
  if (promoPrice !== null && promoPrice >= price) throw new BookPromoPriceError()
}

function assertPublishable(
  book: Pick<Book, 'status' | 'coverPath' | 'ebookPath' | 'format' | 'accessBlockReason'>,
  relations: BookRelations
) {
  if (book.status !== 'published') return
  if (book.accessBlockReason)
    throw new CommerceError('BOOK_ACCESS_SUSPENDED', 'Libere o acesso ao livro antes de publicar.')

  const missing: string[] = []
  if (!book.coverPath?.trim()) missing.push('cover')
  if (!book.ebookPath?.trim()) missing.push('ebook')
  if (!book.format) missing.push('format')
  if (relations.authorIds.length === 0) missing.push('authorIds')
  if (relations.categoryIds.length === 0) missing.push('categoryIds')
  if (missing.length) throw new BookPublicationError(missing)
}

export default class BookService {
  static async create(data: CreateBookData, userId: number) {
    const { authorIds = [], categoryIds = [], price, ...bookData } = data
    const promoPrice = bookData.promoPrice ?? null
    assertPromoPrice(price, promoPrice)

    return db.transaction(async (trx) => {
      await assertIdsExist(trx, 'authors', authorIds, 'authorIds')
      await assertIdsExist(trx, 'categories', categoryIds, 'categoryIds')
      assertPublishable(
        {
          status: bookData.status,
          accessBlockReason: null,
          coverPath: null,
          ebookPath: null,
          format: bookData.format ?? null,
        },
        { authorIds, categoryIds }
      )

      const book = await Book.create(
        {
          ...bookData,
          price: price.toFixed(2),
          isbn: bookData.isbn ?? null,
          subtitle: bookData.subtitle ?? null,
          promoPrice: promoPrice === null ? null : promoPrice.toFixed(2),
          format: bookData.format ?? null,
        },
        { client: trx }
      )

      await replaceRelation(trx, 'author_book', 'author_id', book.id, authorIds)
      await replaceRelation(trx, 'category_book', 'category_id', book.id, categoryIds)
      const relationMap = await loadRelationIds(trx, [book.id])
      const relations = relationMap.get(book.id)!
      await recordAudit(trx, {
        userId,
        action: 'create',
        entityType: 'books',
        entityId: book.id,
        oldValues: null,
        newValues: auditValues(book, relations),
      })

      return book
    })
  }

  static async update(id: number, data: UpdateBookData, userId: number) {
    const { authorIds, categoryIds, price, promoPrice, ...bookData } = data

    return db.transaction(async (trx) => {
      const book = await Book.query({ client: trx })
        .where('id', id)
        .whereNull('deleted_at')
        .forUpdate()
        .first()
      if (!book) return null

      if (book.ebookPath && bookData.format !== undefined && bookData.format !== book.format) {
        throw new BookMediaError()
      }

      const oldRelationMap = await loadRelationIds(trx, [book.id])
      const oldRelations = oldRelationMap.get(book.id)!
      const oldValues = auditValues(book, oldRelations)
      const nextPrice = price ?? Number(book.price)
      const currentPromoPrice = book.promoPrice === null ? null : Number(book.promoPrice)
      const nextPromoPrice = promoPrice === undefined ? currentPromoPrice : promoPrice
      assertPromoPrice(nextPrice, nextPromoPrice)

      if (authorIds !== undefined) await assertIdsExist(trx, 'authors', authorIds, 'authorIds')
      if (categoryIds !== undefined)
        await assertIdsExist(trx, 'categories', categoryIds, 'categoryIds')

      book.merge({
        ...bookData,
        ...(price !== undefined ? { price: price.toFixed(2) } : {}),
        ...(promoPrice !== undefined
          ? { promoPrice: promoPrice === null ? null : promoPrice.toFixed(2) }
          : {}),
      })
      assertPublishable(book, {
        authorIds: authorIds ?? oldRelations.authorIds,
        categoryIds: categoryIds ?? oldRelations.categoryIds,
      })
      await book.save()

      if (authorIds !== undefined) {
        await replaceRelation(trx, 'author_book', 'author_id', book.id, authorIds)
      }
      if (categoryIds !== undefined) {
        await replaceRelation(trx, 'category_book', 'category_id', book.id, categoryIds)
      }

      const newRelationMap = await loadRelationIds(trx, [book.id])
      const newRelations = newRelationMap.get(book.id)!
      await recordAudit(trx, {
        userId,
        action: 'update',
        entityType: 'books',
        entityId: book.id,
        oldValues,
        newValues: auditValues(book, newRelations),
      })

      return book
    })
  }

  static async softDelete(id: number, userId: number) {
    return db.transaction(async (trx) => {
      const book = await Book.query({ client: trx })
        .where('id', id)
        .whereNull('deleted_at')
        .forUpdate()
        .first()
      if (!book) return null

      // Compras e cortesias também travam o livro antes de ativar uma licença.
      const activeLicense = await License.query({ client: trx })
        .where({ bookId: id, status: 'active' })
        .select('id')
        .first()
      if (activeLicense)
        throw new CommerceError(
          'BOOK_HAS_ACTIVE_LICENSES',
          'Este livro tem licenças ativas. Revogue as cortesias ou reembolse os pedidos antes de excluir.'
        )

      const relationMap = await loadRelationIds(trx, [book.id])
      const relations = relationMap.get(book.id)!
      const oldValues = auditValues(book, relations)
      book.deletedAt = DateTime.utc()
      await book.save()
      await recordAudit(trx, {
        userId,
        action: 'delete',
        entityType: 'books',
        entityId: book.id,
        oldValues,
        newValues: null,
      })
      return book
    })
  }

  static async changeAvailability(
    id: number,
    userId: number,
    change: { restore: true } | { reason: string | null }
  ) {
    return db.transaction(async (trx) => {
      const book = await Book.query({ client: trx }).where('id', id).forUpdate().first()
      if (!book) return null

      const oldValues = availabilityValues(book)
      if ('restore' in change) {
        if (!book.deletedAt)
          throw new CommerceError('BOOK_NOT_DELETED', 'Este livro já está na lista do catálogo.')
        book.merge({ deletedAt: null, status: 'unavailable' })
      } else {
        if (book.accessBlockReason === change.reason) return book
        book.accessBlockReason = change.reason
        if (change.reason !== null) book.status = 'unavailable'
      }
      await book.save()
      await recordAudit(trx, {
        userId,
        action: 'update',
        entityType: 'books',
        entityId: id,
        oldValues,
        newValues: availabilityValues(book),
      })
      return book
    })
  }

  static async replaceMedia(
    id: number,
    kind: 'cover' | 'ebook',
    key: string | null,
    format: Book['format'],
    userId: number,
    detectedPageCount?: number
  ) {
    return db.transaction(async (trx) => {
      const book = await Book.query({ client: trx })
        .where('id', id)
        .whereNull('deleted_at')
        .forUpdate()
        .first()
      if (!book) return null
      const relationMap = await loadRelationIds(trx, [id])
      const relations = relationMap.get(id)!
      const oldValues = auditValues(book, relations)
      const previousPath = kind === 'cover' ? book.coverPath : book.ebookPath
      const previousFormat = book.format
      // A concessão de licença também trava esta linha antes de consultar ou alterar as licenças.
      if (kind === 'ebook' && !key && book.ebookPath) {
        const activeLicense = await License.query({ client: trx })
          .where({ bookId: id, status: 'active' })
          .first()
        if (activeLicense)
          throw new CommerceError(
            'EBOOK_HAS_ACTIVE_LICENSES',
            'Há leitores com acesso a este livro. Substitua o e-book para manter a leitura disponível.'
          )
      }
      if (kind === 'cover') book.coverPath = key
      else {
        book.ebookPath = key
        book.format = key ? format : null
        if (key && detectedPageCount !== undefined) book.pageCount = detectedPageCount
      }
      assertPublishable(book, relations)
      if (previousPath === key && previousFormat === book.format)
        return { book, previousPath: null }
      await book.save()
      await recordAudit(trx, {
        userId,
        action: 'update',
        entityType: 'books',
        entityId: id,
        oldValues,
        newValues: auditValues(book, relations),
      })
      return { book, previousPath }
    })
  }

  static async relationIds(bookIds: number[]) {
    return loadRelationIds(db.connection(), bookIds)
  }
}
