import { ReviewSchema } from '#database/schema'
import { belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'

export default class Review extends ReviewSchema {
  @belongsTo(() => User, { foreignKey: 'userId' })
  declare reader: BelongsTo<typeof User>
}
