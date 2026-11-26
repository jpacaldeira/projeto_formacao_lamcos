import type { Book, BookCategory } from './books'
import type { Profile, Order } from './demo-state'
import { assetUrl } from './api-client'
export type Author = { id: number; name: string; photoUrl?: string | null }
export type RemoteBook = {
  id: number
  title: string
  synopsis: string
  price: number
  promoPrice: number | null
  format: string
  pageCount: number
  publicationYear: number
  coverUrl: string | null
  hasEbook: boolean
  accessSuspended?: boolean
  authors?: Author[]
  categories?: BookCategory[]
  createdAt?: string
  language?: string
  publisher?: string
  averageRating?: number | null
}
export type RemoteProgress = { position: string; percentage: number; updatedAt: string }
export type RemoteReview = { id: number; rating: number; comment: string | null }
export type RemoteLicense = {
  book: RemoteBook
  progress?: RemoteProgress | null
  review?: RemoteReview | null
}
export type RemoteUser = {
  id: number
  fullName: string | null
  email: string
  role: string
  createdAt: string
  avatarUrl: string | null
  favoriteBookId?: number | null
  favoriteAuthorId?: number | null
  favoriteAuthorName?: string | null
  isPublic?: boolean
  showReadCount?: boolean
}
export type RemoteOrder = {
  id: number
  orderNumber: string
  status: string
  totalAmount: number
  paymentMethod: 'pix' | 'card'
  payments: number[]
  items: { bookId: number; unitPrice: number }[]
  createdAt: string
}
const palette = [
  ['#f5e9c9', '#343a36'],
  ['#a7becb', '#22394a'],
  ['#b8c5ae', '#2f433b'],
  ['#dbb7ad', '#4a3436'],
]
export function mapBook(b: RemoteBook): Book {
  const [color, ink] = palette[b.id % palette.length]
  return {
    id: b.id,
    title: b.title,
    author: b.authors?.map((a) => a.name).join(', ') || 'Autor não informado',
    authorId: b.authors?.[0]?.id,
    authors: b.authors,
    category: b.categories?.map((c) => c.name).join(', ') || 'Sem categoria',
    categories: b.categories,
    createdAt: b.createdAt,
    price: Math.round(Number(b.promoPrice ?? b.price) * 100),
    format: b.format === 'pdf' ? 'PDF' : 'EPUB',
    pages: b.pageCount,
    year: b.publicationYear,
    color,
    ink,
    art: 'arch',
    synopsis: b.synopsis,
    coverUrl: assetUrl(b.coverUrl),
    hasEbook: b.hasEbook,
    accessSuspended: b.accessSuspended,
    language: b.language,
    publisher: b.publisher,
    averageRating: b.averageRating,
  }
}
export function mapProfile(user: RemoteUser): Profile {
  return {
    name: user.fullName || 'Leitor',
    email: user.email,
    createdAt: user.createdAt.slice(0, 10),
    avatar: assetUrl(user.avatarUrl),
    favoriteBook: user.favoriteBookId ?? 0,
    favoriteAuthor: user.favoriteAuthorName ?? '',
    favoriteAuthorId: user.favoriteAuthorId ?? null,
    isPublic: user.isPublic ?? false,
    showRead: user.showReadCount ?? true,
  }
}
export function mapOrder(o: RemoteOrder): Order {
  return {
    id: String(o.id),
    number: o.orderNumber,
    status: o.status,
    createdAt: o.createdAt,
    items: o.items.map((i) => i.bookId),
    total: Math.round(Number(o.totalAmount) * 100),
    method: o.paymentMethod,
    payments: o.payments,
    itemPrices: Object.fromEntries(
      o.items.map((i) => [i.bookId, Math.round(Number(i.unitPrice) * 100)]),
    ),
  }
}
