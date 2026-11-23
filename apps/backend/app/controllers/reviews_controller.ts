import type { HttpContext } from '@adonisjs/core/http'
import Book from '#models/book'
import Review from '#models/review'
import ReviewService from '#services/review_service'
import ReviewTransformer, { PublicReviewTransformer } from '#transformers/review_transformer'
import { commerceError } from '#exceptions/commerce_error'
import {
  reviewBookValidator,
  reviewIdValidator,
  createReviewValidator,
  updateReviewValidator,
  reviewPageValidator,
  listReviewsValidator,
  hideReviewValidator,
} from '#validators/review'

export default class ReviewsController {
  async publicIndex({ params, request, response, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const { id } = await reviewIdValidator.validate(params)
    const filters = await request.validateUsing(reviewPageValidator)
    const book = await Book.query()
      .where({ id, status: 'published' })
      .whereNull('deleted_at')
      .first()
    if (!book)
      return response.notFound({ code: 'BOOK_NOT_FOUND', message: 'Livro não encontrado.' })
    const reviews = await Review.query()
      .where({ bookId: id, moderationStatus: 'visible' })
      .preload('reader', (query) =>
        query.select('id', 'full_name', 'avatar_path').where({ isPublic: true, isActive: true })
      )
      .orderBy('id', 'desc')
      .paginate(filters.page ?? 1, filters.perPage ?? 20)
    reviews.baseUrl(`/api/v1/catalog/books/${id}/reviews`)
    reviews.queryString({ perPage: filters.perPage ?? 20 })
    return serialize(PublicReviewTransformer.paginate(reviews.all(), reviews.getMeta()))
  }
  async index({ request, response, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const filters = await request.validateUsing(listReviewsValidator)
    const query = Review.query().orderBy('id', 'desc')
    if (filters.bookId) query.where('bookId', filters.bookId)
    if (filters.moderationStatus) query.where('moderationStatus', filters.moderationStatus)
    const reviews = await query.paginate(filters.page ?? 1, filters.perPage ?? 20)
    reviews.baseUrl('/api/v1/reviews')
    const qs = { ...filters }
    delete qs.page
    reviews.queryString({ ...qs, perPage: filters.perPage ?? 20 })
    return serialize(ReviewTransformer.paginate(reviews.all(), reviews.getMeta()))
  }
  async own({ auth, params, response, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const { bookId } = await reviewBookValidator.validate(params)
    const review = await ReviewService.own(auth.getUserOrFail(), bookId)
    return review ? serialize(ReviewTransformer.transform(review)) : { data: null }
  }
  async store(ctx: HttpContext) {
    const input = await ctx.request.validateUsing(createReviewValidator)
    return this.write(ctx, 'create', input)
  }
  async update(ctx: HttpContext) {
    const input = await ctx.request.validateUsing(updateReviewValidator)
    if (Object.keys(input).length === 0)
      return ctx.response.unprocessableEntity({
        code: 'EMPTY_REVIEW_UPDATE',
        message: 'Envie nota ou comentário.',
      })
    return this.write(ctx, 'update', input)
  }
  async destroy(ctx: HttpContext) {
    return this.write(ctx, 'delete')
  }
  private async write(
    ctx: HttpContext,
    action: 'create' | 'update' | 'delete',
    input = {} as { rating?: number; comment?: string | null }
  ) {
    ctx.response.header('Cache-Control', 'private, no-store')
    const { bookId } = await reviewBookValidator.validate(ctx.params)
    try {
      const review = await ReviewService.write(ctx.auth.getUserOrFail(), bookId, action, input)
      if (action === 'delete') return ctx.response.noContent()
      const result = await ctx.serialize(ReviewTransformer.transform(review))
      return action === 'create' ? ctx.response.created(result) : result
    } catch (error) {
      return commerceError(ctx.response, error)
    }
  }
  async hide(ctx: HttpContext) {
    const { reason } = await ctx.request.validateUsing(hideReviewValidator)
    return this.moderate(ctx, reason)
  }
  async restore(ctx: HttpContext) {
    return this.moderate(ctx, null)
  }
  private async moderate(ctx: HttpContext, reason: string | null) {
    ctx.response.header('Cache-Control', 'private, no-store')
    const { id } = await reviewIdValidator.validate(ctx.params)
    try {
      const review = await ReviewService.moderate(ctx.auth.getUserOrFail(), id, reason)
      return ctx.serialize(ReviewTransformer.transform(review))
    } catch (error) {
      return commerceError(ctx.response, error)
    }
  }
}
