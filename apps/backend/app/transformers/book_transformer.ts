import type Book from '#models/book'
import { BaseTransformer } from '@adonisjs/core/transformers'

export interface BookRelations {
  authorIds: number[]
  categoryIds: number[]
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
  authorIds: number[]
  categoryIds: number[]
  createdAt: string
  updatedAt: string
}

export function toBookResource(book: Book, relations: BookRelations): BookResource {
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
    authorIds: relations.authorIds,
    categoryIds: relations.categoryIds,
    createdAt: book.createdAt.toISO() ?? book.createdAt.toString(),
    updatedAt: book.updatedAt.toISO() ?? book.updatedAt.toString(),
  }
}

export default class BookTransformer extends BaseTransformer<BookResource> {
  async toObject() {
    return this.resource
  }
}
