import { OrderSchema } from '#database/schema'
import { column } from '@adonisjs/lucid/orm'

export default class Order extends OrderSchema {
  @column()
  declare paymentInstallments: number
}
