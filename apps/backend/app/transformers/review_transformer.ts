import { BaseTransformer } from '@adonisjs/core/transformers'
import type Review from '#models/review'
export class PublicReviewTransformer extends BaseTransformer<Review> {
  toObject() {
    return {
      id: this.resource.id,
      rating: this.resource.rating,
      comment: this.resource.comment,
      createdAt: this.resource.createdAt.toUTC().toISO(),
      updatedAt: this.resource.updatedAt.toUTC().toISO(),
    }
  }
}
export default class ReviewTransformer extends PublicReviewTransformer {
  toObject() {
    return {
      ...super.toObject(),
      bookId: this.resource.bookId,
      userId: this.resource.userId,
      moderationStatus: this.resource.moderationStatus,
      hiddenReason: this.resource.hiddenReason,
    }
  }
}
