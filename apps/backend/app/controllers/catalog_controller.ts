import type { HttpContext } from '@adonisjs/core/http'
import Book from '#models/book'
import BookService from '#services/book_service'
import BookTransformer, { toBookResource } from '#transformers/book_transformer'
import { catalogValidator, commerceIdValidator } from '#validators/commerce'

export default class CatalogController {
  async index({ request, response, serialize }: HttpContext) {
    const filters = await request.validateUsing(catalogValidator)
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    )
      return response.unprocessableEntity({
        code: 'INVALID_PRICE_RANGE',
        message: 'O preço mínimo deve ser menor ou igual ao máximo.',
      })
    const query = Book.query()
      .where('status', 'published')
      .whereNull('deleted_at')
      .orderBy('title')
      .orderBy('id')
    if (filters.search) {
      const escaped = `%${filters.search.replace(/[\\%_]/g, '\\$&')}%`
      query.where((builder) =>
        builder
          .whereILike('title', escaped)
          .orWhereILike('subtitle', escaped)
          .orWhereRaw(
            'EXISTS (SELECT 1 FROM author_book ab JOIN authors a ON a.id = ab.author_id WHERE ab.book_id = books.id AND a.name ILIKE ?)',
            [escaped]
          )
      )
    }
    if (filters.authorId)
      query.whereRaw(
        'EXISTS (SELECT 1 FROM author_book ab WHERE ab.book_id = books.id AND ab.author_id = ?)',
        [filters.authorId]
      )
    if (filters.categoryId)
      query.whereRaw(
        'EXISTS (SELECT 1 FROM category_book cb WHERE cb.book_id = books.id AND cb.category_id = ?)',
        [filters.categoryId]
      )
    if (filters.minPrice !== undefined)
      query.whereRaw('COALESCE(promo_price, price) >= ?', [filters.minPrice])
    if (filters.maxPrice !== undefined)
      query.whereRaw('COALESCE(promo_price, price) <= ?', [filters.maxPrice])
    const books = await query.paginate(filters.page ?? 1, filters.perPage ?? 20)
    books.baseUrl('/api/v1/catalog/books')
    const queryFilters = { ...filters }
    delete queryFilters.page
    books.queryString({ ...queryFilters, perPage: filters.perPage ?? 20 })
    const relations = await BookService.relationIds(books.all().map((book) => book.id))
    const resources = await Promise.all(
      books.all().map((book) => toBookResource(book, relations.get(book.id)!))
    )
    return serialize(BookTransformer.paginate(resources, books.getMeta()))
  }
  async show({ params, response, serialize }: HttpContext) {
    const { id } = await commerceIdValidator.validate(params)
    const book = await Book.query()
      .where('id', id)
      .where('status', 'published')
      .whereNull('deleted_at')
      .first()
    if (!book)
      return response.notFound({ code: 'BOOK_NOT_FOUND', message: 'Livro não encontrado.' })
    const relations = await BookService.relationIds([id])
    return serialize(BookTransformer.transform(await toBookResource(book, relations.get(id)!)))
  }
}
