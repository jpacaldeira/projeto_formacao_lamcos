import { BaseTransformer } from '@adonisjs/core/transformers'
import type Annotation from '#models/annotation'

export default class AnnotationTransformer extends BaseTransformer<Annotation> {
  toObject() {
    return {
      id: this.resource.id,
      userId: this.resource.userId,
      bookId: this.resource.bookId,
      type: this.resource.type,
      startPosition: this.resource.startPosition,
      endPosition: this.resource.endPosition,
      highlightedText: this.resource.highlightedText,
      note: this.resource.note,
      color: this.resource.color,
      createdAt: this.resource.createdAt.toUTC().toISO(),
      updatedAt: this.resource.updatedAt.toUTC().toISO(),
    }
  }
}
