import type Author from '#models/author'
import { BaseTransformer } from '@adonisjs/core/transformers'
import drive from '@adonisjs/drive/services/main'

export default class AuthorTransformer extends BaseTransformer<Author> {
  async toObject() {
    return {
      ...this.pick(this.resource, ['id', 'name', 'bio', 'nationality', 'createdAt', 'updatedAt']),
      birthDate: this.resource.birthDate?.toISODate() ?? null,
      photoUrl: this.resource.photoPath
        ? await drive.use('authors').getUrl(this.resource.photoPath)
        : null,
    }
  }
}
