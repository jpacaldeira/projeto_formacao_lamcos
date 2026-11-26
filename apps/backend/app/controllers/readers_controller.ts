import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import drive from '@adonisjs/drive/services/main'
import User from '#models/user'
import Book from '#models/book'
import Review from '#models/review'
import BookService from '#services/book_service'
import { toBookResource } from '#transformers/book_transformer'
import { publicReaderIdentity } from '#transformers/user_transformer'
import { userIdValidator } from '#validators/user_management'

export default class ReadersController {
  async show({ params, response }: HttpContext) {
    // A profile becoming private must immediately disappear, including its avatar.
    response.header('Cache-Control', 'private, no-store')
    const { id } = await userIdValidator.validate(params)
    const user = await User.query().where({ id, isPublic: true, isActive: true }).first()
    if (!user)
      return response.notFound({ code: 'READER_NOT_FOUND', message: 'Leitor não encontrado.' })
    await user.load('favoriteAuthor')
    const book = user.favoriteBookId
      ? await Book.query()
          .where({ id: user.favoriteBookId, status: 'published' })
          .whereNull('deleted_at')
          .first()
      : null
    const author = user.favoriteAuthor
    const favoriteAuthor = author
      ? {
          id: author.id,
          name: author.name,
          photoUrl: author.photoPath ? await drive.use('authors').getUrl(author.photoPath) : null,
        }
      : null
    const count = user.showReadCount
      ? await db
          .from('reading_progress')
          .join('books', 'books.id', 'reading_progress.book_id')
          .where('reading_progress.user_id', id)
          .where('reading_progress.percentage', '>=', 100)
          .where('books.status', 'published')
          .whereNull('books.deleted_at')
          .count('* as total')
          .first()
      : null
    const reviews = await Review.query()
      .join('books', 'books.id', 'reviews.book_id')
      .where('reviews.user_id', id)
      .where('reviews.moderation_status', 'visible')
      .where('books.status', 'published')
      .whereNull('books.deleted_at')
      .select('reviews.*', 'books.title as book_title', 'books.cover_path as book_cover_path')
      .orderBy('reviews.id', 'desc')
    const bookIds = [...new Set([...(book ? [book.id] : []), ...reviews.map((review) => review.bookId)])]
    const relations = await BookService.relationIds(bookIds)
    const favoriteBook = book ? await toBookResource(book, relations.get(book.id)!) : null
    const visibleReviews = await Promise.all(
      reviews.map(async (review) => {
        const coverPath = review.$extras.book_cover_path as string | null
        const authors = relations.get(review.bookId)?.authors ?? []
        return {
          id: review.id,
          bookId: review.bookId,
          bookTitle: review.$extras.book_title,
          bookCoverUrl: coverPath ? await drive.use('bookCovers').getUrl(coverPath) : null,
          bookAuthor: authors.map(({ name }) => name).join(', '),
          rating: review.rating,
          comment: review.comment,
          createdAt: review.createdAt.toUTC().toISO(),
          updatedAt: review.updatedAt.toUTC().toISO(),
        }
      })
    )
    return {
      data: {
        ...publicReaderIdentity(user),
        createdAt: user.createdAt.toISO(),
        favoriteBook,
        favoriteAuthor,
        readCount: user.showReadCount ? Number(count?.total ?? 0) : null,
        reviews: visibleReviews,
      },
    }
  }
}
