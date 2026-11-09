import { BaseTransformer } from '@adonisjs/core/transformers'
import type Order from '#models/order'
import OrderItem from '#models/order_item'

export async function orderResources(orders: Order[]) {
  const items = orders.length
    ? await OrderItem.query()
        .whereIn(
          'order_id',
          orders.map((order) => order.id)
        )
        .orderBy('id')
    : []
  return orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    status: order.status,
    paymentMethod: order.paymentMethod,
    totalAmount: Number(order.totalAmount),
    refundReason: order.refundReason,
    createdAt: order.createdAt.toISO(),
    updatedAt: order.updatedAt.toISO(),
    items: items
      .filter((item) => item.orderId === order.id)
      .map((item) => ({ id: item.id, bookId: item.bookId, unitPrice: Number(item.unitPrice) })),
  }))
}
type OrderResource = Awaited<ReturnType<typeof orderResources>>[number]
export default class OrderTransformer extends BaseTransformer<OrderResource> {
  toObject() {
    return this.resource
  }
}
