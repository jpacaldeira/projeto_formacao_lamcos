import { BaseTransformer } from '@adonisjs/core/transformers'
import type ReadingProgress from '#models/reading_progress'

export default class ReadingProgressTransformer extends BaseTransformer<ReadingProgress> {
  toObject() {
    return {
      id: this.resource.id,
      userId: this.resource.userId,
      bookId: this.resource.bookId,
      position: this.resource.position,
      percentage: Number(this.resource.percentage),
      lastDevice: this.resource.lastDevice,
      updatedAt: this.resource.updatedAt.toUTC().toISO(),
    }
  }
}
