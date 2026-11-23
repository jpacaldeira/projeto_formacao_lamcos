import { BaseTransformer } from '@adonisjs/core/transformers'
import type Review from '#models/review'
import { publicReaderIdentity } from '#transformers/user_transformer'

function reviewContent(review: Review) {
  return {
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt.toUTC().toISO(),
    updatedAt: review.updatedAt.toUTC().toISO(),
  }
}

export class PublicReviewTransformer extends BaseTransformer<Review> {
  toObject() {
    const { reader } = this.resource
    return {
      ...reviewContent(this.resource),
      reader: reader ? publicReaderIdentity(reader) : null,
    }
  }
}
export default class ReviewTransformer extends BaseTransformer<Review> {
  toObject() {
    return {
      ...reviewContent(this.resource),
      bookId: this.resource.bookId,
      userId: this.resource.userId,
      moderationStatus: this.resource.moderationStatus,
      hiddenReason: this.resource.hiddenReason,
    }
  }
}
