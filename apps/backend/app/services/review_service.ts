import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type { Infer } from '@vinejs/vine/types'
import type User from '#models/user'
import Book from '#models/book'
import Review from '#models/review'
import License from '#models/license'
import { CommerceError } from '#exceptions/commerce_error'
import { recordAudit } from '#services/audit_service'
import { createReviewValidator, type updateReviewValidator } from '#validators/review'
type Actor = Pick<User, 'id' | 'role'>
function role(actor: Actor, allowed: User['role'][]) {
  if (!allowed.includes(actor.role))
    throw new CommerceError(
      'ROLE_ACCESS_DENIED',
      'Seu perfil não pode realizar esta operação.',
      403
    )
}
function missing(): never {
  throw new CommerceError('REVIEW_NOT_FOUND', 'Avaliação não encontrada.', 404)
}
async function lockBook(trx: TransactionClientContract, bookId: number) {
  const book = await Book.query({ client: trx }).where('id', bookId).forUpdate().first()
  if (!book) throw new CommerceError('BOOK_NOT_FOUND', 'Livro não encontrado.', 404)
  return book
}
async function recalculate(trx: TransactionClientContract, book: Book) {
  const result = await trx.rawQuery(
    "SELECT round(avg(rating)::numeric, 2) AS average FROM reviews WHERE book_id = ? AND moderation_status = 'visible'",
    [book.id]
  )
  book.averageRating = result.rows[0].average
  await book.save()
}
export default class ReviewService {
  static async own(actor: Actor, bookId: number) {
    role(actor, ['reader'])
    return Review.query().where({ userId: actor.id, bookId }).first()
  }
  static async write(
    actor: Actor,
    bookId: number,
    action: 'create' | 'update' | 'delete',
    input: Infer<typeof updateReviewValidator> = {}
  ) {
    role(actor, ['reader'])
    return db.transaction(async (trx) => {
      const owner = await trx.rawQuery(
        'SELECT is_active FROM users WHERE id = ? FOR NO KEY UPDATE',
        [actor.id]
      )
      if (!owner.rows[0]?.is_active)
        throw new CommerceError('ACCOUNT_INACTIVE', 'Esta conta está inativa.', 403)
      const book = await lockBook(trx, bookId)
      if (action !== 'delete') {
        const license = await License.query({ client: trx })
          .where({ userId: actor.id, bookId, status: 'active' })
          .forShare()
          .first()
        if (!license)
          throw new CommerceError(
            'LIBRARY_BOOK_NOT_FOUND',
            'Livro não encontrado na sua biblioteca.',
            404
          )
      }
      let review = await Review.query({ client: trx })
        .where({ userId: actor.id, bookId })
        .forUpdate()
        .first()
      if (action === 'create') {
        if (review)
          throw new CommerceError(
            'REVIEW_ALREADY_EXISTS',
            'Você já avaliou este livro. Edite a avaliação existente.'
          )
        const values = await createReviewValidator.validate(input)
        review = await Review.create(
          {
            userId: actor.id,
            bookId,
            rating: values.rating,
            comment: values.comment ?? null,
            moderationStatus: 'visible',
            hiddenReason: null,
          },
          { client: trx }
        )
      } else {
        if (!review) return missing()
        if (action === 'delete') await review.delete()
        else {
          review.merge({ ...input, updatedAt: DateTime.utc() })
          await review.save()
        }
      }
      await recalculate(trx, book)
      return review
    })
  }
  static async moderate(actor: Actor, id: number, reason: string | null) {
    role(actor, ['admin', 'support'])
    const candidate = await Review.find(id)
    if (!candidate) return missing()
    return db.transaction(async (trx) => {
      const book = await lockBook(trx, candidate.bookId)
      const review = await Review.query({ client: trx }).where('id', id).forUpdate().first()
      if (!review) return missing()
      const oldValues = review.toJSON()
      review.merge({
        moderationStatus: reason === null ? 'visible' : 'hidden',
        hiddenReason: reason,
        updatedAt: DateTime.utc(),
      })
      await review.save()
      await recalculate(trx, book)
      await recordAudit(trx, {
        userId: actor.id,
        action: 'update',
        entityType: 'reviews',
        entityId: id,
        oldValues,
        newValues: review.toJSON(),
      })
      return review
    })
  }
}
