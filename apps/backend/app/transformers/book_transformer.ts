import type Book from '#models/book'
import { BaseTransformer } from '@adonisjs/core/transformers'
import drive from '@adonisjs/drive/services/main'

export interface BookRelations {
  authorIds: number[]
  categoryIds: number[]
  authors?: { id: number; name: string; photoUrl: string | null }[]
  categories?: { id: number; name: string }[]
}

export interface BookResource {
  id: number
  isbn: string | null
  title: string
  subtitle: string | null
  synopsis: string
  language: string
  pageCount: number
  publicationYear: number
  publisher: string
  price: number
  promoPrice: number | null
  format: Book['format']
  status: Book['status']
  coverUrl: string | null
  hasEbook: boolean
  averageRating: number | null
  authorIds: number[]
  categoryIds: number[]
  authors: { id: number; name: string; photoUrl: string | null }[]
  categories: { id: number; name: string }[]
  createdAt: string
  updatedAt: string
}

export async function toBookResource(book: Book, relations: BookRelations): Promise<BookResource> {
  return {
    id: book.id,
    isbn: book.isbn,
    title: book.title,
    subtitle: book.subtitle,
    synopsis: book.synopsis,
    language: book.language,
    pageCount: book.pageCount,
    publicationYear: book.publicationYear,
    publisher: book.publisher,
    price: Number(book.price),
    promoPrice: book.promoPrice === null ? null : Number(book.promoPrice),
    format: book.format,
    status: book.status,
    coverUrl: book.coverPath ? await drive.use('bookCovers').getUrl(book.coverPath) : null,
    hasEbook: Boolean(book.ebookPath),
    averageRating: book.averageRating ? Number(book.averageRating) : null,
    authorIds: relations.authorIds,
    categoryIds: relations.categoryIds,
    authors: relations.authors ?? [],
    categories: relations.categories ?? [],
    createdAt: book.createdAt.toISO() ?? book.createdAt.toString(),
    updatedAt: book.updatedAt.toISO() ?? book.updatedAt.toString(),
  }
}

export async function toAdminBookResource(book: Book, relations: BookRelations) {
  return {
    ...(await toBookResource(book, relations)),
    ...(book.deletedAt && { deletedAt: book.deletedAt.toISO() }),
    accessBlockReason: book.accessBlockReason,
  }
}

export class AdminBookTransformer extends BaseTransformer<Awaited<ReturnType<typeof toAdminBookResource>>> {
  toObject() {
    return this.resource
  }
}

export default class BookTransformer extends BaseTransformer<BookResource> {
  async toObject() {
    return this.resource
  }
}
