import { ApiError, apiBase, requestApi, type ApiPage } from './api'

type NamedRelation = { id: number; name: string }

export type Book = {
  id: number
  title: string
  subtitle: string | null
  isbn: string | null
  synopsis: string
  language: string
  pageCount: number
  publicationYear: number
  publisher: string
  price: number
  promoPrice: number | null
  format: 'pdf' | 'epub' | null
  coverUrl: string | null
  hasEbook: boolean
  averageRating: number | null
  authors: NamedRelation[]
  categories: NamedRelation[]
}

export function coverSource(path: string | null) {
  if (!path) return undefined
  if (/^https?:\/\//i.test(path)) return path
  if (path.startsWith('/uploads/book-covers/')) return apiBase() + path
  return undefined
}

export function getCatalog(search: string, page: number, signal: AbortSignal) {
  const filter = search ? '&search=' + encodeURIComponent(search) : ''
  return requestApi<ApiPage<Book>>('/catalog/books?page=' + page + '&perPage=24' + filter, { signal })
}

export async function getBook(id: number, signal: AbortSignal) {
  try {
    const result = await requestApi<{ data: Book }>('/catalog/books/' + id, { signal })
    return result.data
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      throw new ApiError(404, 'Este livro não está disponível no catálogo.')
    }
    throw error
  }
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const rating = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function formatMoney(amount: number) {
  return currency.format(amount)
}

export function bookPrice(book: Book) {
  const price = book.promoPrice ?? book.price
  return price === 0 ? 'Grátis' : formatMoney(price)
}

export function bookAuthors(book: Book) {
  return book.authors.map(({ name }) => name).join(', ') || 'Autoria não informada'
}

export function bookRating(value: number) {
  return rating.format(value) + ' de 5'
}
