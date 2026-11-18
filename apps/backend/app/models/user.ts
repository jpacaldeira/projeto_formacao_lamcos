import { UserSchema } from '#database/schema'
import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Author from '#models/author'
import Book from '#models/book'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import type { AccessToken } from '@adonisjs/auth/access_tokens'
import TransactionalAccessTokensProvider from '#services/transactional_access_tokens_provider'

export default class User extends compose(UserSchema, withAuthFinder(hash)) {
  static accessTokens = new TransactionalAccessTokensProvider<typeof User>({
    tokenableModel: User,
    expiresIn: '7 days',
  })
  declare currentAccessToken?: AccessToken

  @column()
  declare favoriteBookId: number | null

  @column()
  declare favoriteAuthorId: number | null

  @column()
  declare isPublic: boolean

  @column()
  declare showReadCount: boolean

  @belongsTo(() => Book, { foreignKey: 'favoriteBookId' })
  declare favoriteBook: BelongsTo<typeof Book>

  @belongsTo(() => Author, { foreignKey: 'favoriteAuthorId' })
  declare favoriteAuthor: BelongsTo<typeof Author>

  get initials() {
    const [first, last] = this.fullName ? this.fullName.split(' ') : this.email.split('@')
    if (first && last) {
      return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
    }
    return `${first.slice(0, 2)}`.toUpperCase()
  }
}
