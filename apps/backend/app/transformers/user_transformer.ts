import type User from '#models/user'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class UserTransformer extends BaseTransformer<User> {
  toObject() {
    return {
      ...this.pick(this.resource, [
        'id',
        'fullName',
        'email',
        'role',
        'isActive',
        'createdAt',
        'updatedAt',
        'initials',
        'favoriteBookId',
        'favoriteAuthorId',
        'isPublic',
        'showReadCount',
      ]),
      favoriteAuthorName: this.resource.favoriteAuthor?.name ?? null,
      avatarUrl: this.resource.avatarPath ? `/api/v1/users/${this.resource.id}/avatar` : null,
    }
  }
}
