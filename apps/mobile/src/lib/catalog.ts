import Constants from 'expo-constants'
import { Platform } from 'react-native'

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
  averageRating: number | null
  authors: NamedRelation[]
  categories: NamedRelation[]
}

type CatalogPage = { data: Book[]; metadata: { currentPage: number; lastPage: number; total: number } }

function apiBase() {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim()
  if (configured) return configured.replace(/\/+$/, '')
  if (__DEV__) {
    if (Platform.OS === 'web') return '/orelha-dev'
    const host = Constants.expoConfig?.hostUri
    if (host) return 'http://' + host + '/orelha-dev'
  }
  throw new Error('Configure o endereço da API da Orelha.')
}

export function coverSource(path: string | null) {
  if (!path) return undefined
  if (/^https?:\/\//i.test(path)) return path
  if (path.startsWith('/uploads/book-covers/')) return apiBase() + path
  return undefined
}

async function get<T>(path: string, signal: AbortSignal): Promise<T> {
  const url = apiBase() + '/api/v1' + path
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } }).catch(() => {
    throw new Error('Confira a conexão com a API da Orelha e tente novamente.')
  })
  if (response.status === 404) throw new Error('Este livro não está disponível no catálogo.')
  if (!response.ok) throw new Error('Confira se a API da Orelha está rodando e tente novamente.')
  return response.json() as Promise<T>
}

export function getCatalog(search: string, page: number, signal: AbortSignal) {
  const filter = search ? '&search=' + encodeURIComponent(search) : ''
  return get<CatalogPage>('/catalog/books?page=' + page + '&perPage=24' + filter, signal)
}

export async function getBook(id: number, signal: AbortSignal) {
  const result = await get<{ data: Book }>('/catalog/books/' + id, signal)
  return result.data
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const rating = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function bookPrice(book: Book) {
  const price = book.promoPrice ?? book.price
  return price === 0 ? 'Grátis' : currency.format(price)
}

export function bookAuthors(book: Book) {
  return book.authors.map(({ name }) => name).join(', ') || 'Autoria não informada'
}

export function bookRating(value: number) {
  return rating.format(value) + ' de 5'
}
