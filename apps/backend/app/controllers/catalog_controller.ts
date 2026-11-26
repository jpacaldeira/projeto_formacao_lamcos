import type { HttpContext } from '@adonisjs/core/http'
import Book from '#models/book'
import Author from '#models/author'
import Category from '#models/category'
import drive from '@adonisjs/drive/services/main'
import { BaseTransformer } from '@adonisjs/core/transformers'
import BookService from '#services/book_service'
import BookTransformer, { toBookResource } from '#transformers/book_transformer'
import {
  catalogSelectorValidator,
  catalogValidator,
  commerceIdValidator,
} from '#validators/commerce'

type SelectorResource = { id: number; name: string; photoUrl?: string | null }
// As colunas são constantes locais. O termo pesquisado sempre é passado como parâmetro.
function normalized(column: string) {
  return `lower(translate(${column}, 'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ',
    'aaaaaeeeeiiiiooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN'))`
}

const searchText = normalized(`concat_ws(' ', books.title, books.subtitle,
  (SELECT string_agg(a.name, ' ') FROM author_book ab JOIN authors a ON a.id = ab.author_id WHERE ab.book_id = books.id),
  (SELECT string_agg(c.name, ' ') FROM category_book cb JOIN categories c ON c.id = cb.category_id WHERE cb.book_id = books.id)
)`)

function escapeLike(term: string) {
  return term.replace(/[\\%_]/g, '\\$&')
}

function nearbyWord(term: string) {
  if (!/^[a-z0-9]{4,24}$/.test(term)) return null
  // Uma troca, remoção ou inserção por palavra. O prefixo começa em uma fronteira.
  const variations = Array.from(term, (_, index) => {
    const before = term.slice(0, index)
    const after = term.slice(index + 1)
    const next = term.slice(index)
    return [before + '[[:alnum:]]' + after, before + after + '\\M', before + '[[:alnum:]]' + next]
  })
  return `\\m(${variations.flat().join('|')})`
}

class SelectorTransformer extends BaseTransformer<SelectorResource> {
  toObject() {
    return this.resource
  }
}

export default class CatalogController {
  async authors({ request, serialize }: HttpContext) {
    const filters = await request.validateUsing(catalogSelectorValidator)
    const query = Author.query().orderBy('name').orderBy('id')
    if (filters.search) query.whereILike('name', `%${filters.search.replace(/[\\%_]/g, '\\$&')}%`)
    const authors = await query.paginate(filters.page ?? 1, filters.perPage ?? 20)
    authors.baseUrl('/api/v1/catalog/authors')
    authors.queryString({ search: filters.search, perPage: filters.perPage ?? 20 })
    const resources = await Promise.all(
      authors.all().map(async (author) => ({
        id: author.id,
        name: author.name,
        photoUrl: author.photoPath ? await drive.use('authors').getUrl(author.photoPath) : null,
      }))
    )
    return serialize(SelectorTransformer.paginate(resources, authors.getMeta()))
  }

  async categories({ request, serialize }: HttpContext) {
    const filters = await request.validateUsing(catalogSelectorValidator)
    const query = Category.query().orderBy('name').orderBy('id')
    if (filters.search) query.whereILike('name', `%${filters.search.replace(/[\\%_]/g, '\\$&')}%`)
    const categories = await query.paginate(filters.page ?? 1, filters.perPage ?? 20)
    categories.baseUrl('/api/v1/catalog/categories')
    categories.queryString({ search: filters.search, perPage: filters.perPage ?? 20 })
    return serialize(
      SelectorTransformer.paginate(
        categories.all().map((category) => ({ id: category.id, name: category.name })),
        categories.getMeta()
      )
    )
  }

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
    const query = Book.query().where('status', 'published').whereNull('deleted_at')
    if (filters.search) {
      const term = filters.search.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
      const words = [...new Set(term.split(/\s+/))]
      for (const word of words) {
        const contains = `%${escapeLike(word)}%`
        const nearby = nearbyWord(word)
        query.where((builder) => {
          builder.whereRaw(`${searchText} LIKE ?`, [contains])
          if (nearby) builder.orWhereRaw(`${searchText} ~ ?`, [nearby])
        })
      }
      const title = normalized('books.title')
      const phrase = escapeLike(term)
      query.orderByRaw(
        `CASE WHEN ${title} = ? THEN 0 WHEN ${title} LIKE ? THEN 1
          WHEN ${searchText} LIKE ? THEN 2 ELSE 3 END`,
        [term, `${phrase}%`, `%${phrase}%`]
      )
    }
    query.orderBy('title').orderBy('id')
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
