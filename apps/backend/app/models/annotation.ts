import { DateTime } from 'luxon'
import { column } from '@adonisjs/lucid/orm'
import { AnnotationSchema } from '#database/schema'

export default class Annotation extends AnnotationSchema {
  // Preserva o horário da edição definido pelo serviço, inclusive em requisições atrasadas.
  @column.dateTime({ autoCreate: true })
  declare updatedAt: DateTime
}
