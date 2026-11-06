import type { HttpContext } from '@adonisjs/core/http'
import Book from '#models/book'
import BookService, {
  BookPromoPriceError,
  BookRelationsError,
  BookPublicationError,
  BookMediaError,
} from '#services/book_service'
import BookTransformer, { toBookResource } from '#transformers/book_transformer'
import {
  bookIdValidator,
  createBookValidator,
  listBooksValidator,
  updateBookValidator,
} from '#validators/book'

function isIsbnUniqueViolation(error: unknown) {
  if (typeof error !== 'object' || error === null) return false
  return (
    'code' in error &&
    error.code === '23505' &&
    'constraint' in error &&
    error.constraint === 'books_isbn_unique'
  )
}

function relationForeignKeyField(error: unknown) {
  if (typeof error !== 'object' || error === null) return null
  if (!('code' in error) || error.code !== '23503' || !('constraint' in error)) return null
  if (error.constraint === 'author_book_author_id_foreign') return 'authorIds'
  if (error.constraint === 'category_book_category_id_foreign') return 'categoryIds'
  return null
}

export default class BooksController {
  async index({ request, serialize }: HttpContext) {
    const filters = await request.validateUsing(listBooksValidator)
    const { page = 1, perPage = 20, search, status, format, authorId, categoryId } = filters

    const query = Book.query().whereNull('deleted_at').orderBy('title', 'asc').orderBy('id', 'asc')

    if (search) {
      const escaped = search.replace(/[\\%_]/g, '\\$&')
      query.where((builder) => {
        builder
          .whereILike('title', `%${escaped}%`)
          .orWhereILike('subtitle', `%${escaped}%`)
          .orWhereILike('isbn', `%${escaped}%`)
      })
    }
    if (status) query.where('status', status)
    if (format) query.where('format', format)
    if (authorId) {
      query.whereRaw(
        'EXISTS (SELECT 1 FROM author_book WHERE author_book.book_id = books.id AND author_book.author_id = ?)',
        [authorId]
      )
    }
    if (categoryId) {
      query.whereRaw(
        'EXISTS (SELECT 1 FROM category_book WHERE category_book.book_id = books.id AND category_book.category_id = ?)',
        [categoryId]
      )
    }

    const books = await query.paginate(page, perPage)
    books.baseUrl('/api/v1/books')
    books.queryString({
      perPage,
      ...(search ? { search } : {}),
      ...(status ? { status } : {}),
      ...(format ? { format } : {}),
      ...(authorId ? { authorId } : {}),
      ...(categoryId ? { categoryId } : {}),
    })

    const relations = await BookService.relationIds(books.all().map((book) => book.id))
    const resources = await Promise.all(
      books
        .all()
        .map((book) =>
          toBookResource(book, relations.get(book.id) ?? { authorIds: [], categoryIds: [] })
        )
    )
    return serialize(BookTransformer.paginate(resources, books.getMeta()))
  }

  async store({ request, response, auth, serialize }: HttpContext) {
    const data = await request.validateUsing(createBookValidator)
    try {
      const book = await BookService.create(data, auth.getUserOrFail().id)
      const relationMap = await BookService.relationIds([book.id])
      const relations = relationMap.get(book.id)!
      return response.created(
        await serialize(BookTransformer.transform(await toBookResource(book, relations)))
      )
    } catch (error) {
      return this.handleMutationError(error, response)
    }
  }

  async show({ params, response, serialize }: HttpContext) {
    const { id } = await bookIdValidator.validate(params)
    const book = await Book.query().where('id', id).whereNull('deleted_at').first()
    if (!book) return this.notFound(response)

    const relationMap = await BookService.relationIds([book.id])
    const relations = relationMap.get(book.id)!
    return serialize(BookTransformer.transform(await toBookResource(book, relations)))
  }

  async update({ params, request, response, auth, serialize }: HttpContext) {
    const { id } = await bookIdValidator.validate(params)
    const data = await request.validateUsing(updateBookValidator)
    if (Object.keys(data).length === 0) {
      return response.unprocessableEntity({
        code: 'EMPTY_BOOK_UPDATE',
        message: 'Envie pelo menos um campo de livro para alterar.',
        fields: [],
      })
    }

    try {
      const book = await BookService.update(id, data, auth.getUserOrFail().id)
      if (!book) return this.notFound(response)
      const relationMap = await BookService.relationIds([book.id])
      const relations = relationMap.get(book.id)!
      return serialize(BookTransformer.transform(await toBookResource(book, relations)))
    } catch (error) {
      return this.handleMutationError(error, response)
    }
  }

  async destroy({ params, response, auth }: HttpContext) {
    const { id } = await bookIdValidator.validate(params)
    const book = await BookService.softDelete(id, auth.getUserOrFail().id)
    if (!book) return this.notFound(response)
    return response.noContent()
  }

  private handleMutationError(error: unknown, response: HttpContext['response']) {
    if (error instanceof BookMediaError) {
      return response.unprocessableEntity({ code: error.code, message: error.message })
    }
    if (error instanceof BookPublicationError) {
      return response.unprocessableEntity({
        code: error.code,
        message: error.message,
        fields: error.missingFields.map((field) => ({ field, rule: 'requiredForPublication' })),
      })
    }
    if (error instanceof BookRelationsError) {
      return response.unprocessableEntity({
        code: error.code,
        message: error.message,
        fields: [{ field: error.field, ids: error.missingIds }],
      })
    }
    if (error instanceof BookPromoPriceError) {
      return response.unprocessableEntity({
        code: error.code,
        message: error.message,
        fields: [{ field: 'promoPrice', rule: 'lessThanPrice' }],
      })
    }
    if (isIsbnUniqueViolation(error)) {
      return response.conflict({
        code: 'BOOK_ISBN_CONFLICT',
        message: 'Já existe um livro cadastrado com esse ISBN.',
      })
    }
    const relationField = relationForeignKeyField(error)
    if (relationField) {
      return response.unprocessableEntity({
        code: 'BOOK_RELATION_NOT_FOUND',
        message: 'Um autor ou categoria deixou de existir durante a gravação.',
        fields: [{ field: relationField }],
      })
    }
    throw error
  }

  private notFound(response: HttpContext['response']) {
    return response.notFound({ code: 'BOOK_NOT_FOUND', message: 'Livro não encontrado.' })
  }
}
