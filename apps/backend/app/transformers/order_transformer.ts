import { BaseTransformer } from '@adonisjs/core/transformers'
import type Order from '#models/order'
import OrderItem from '#models/order_item'
import { commerceReferences } from '#services/commerce_references'

/** Parcelas em centavos; o resto fica nas primeiras parcelas, sem perder um centavo. */
export function paymentAmounts(totalAmount: string, installments: number): number[] {
  const [whole, fraction = ''] = totalAmount.split('.')
  const total = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  const count = installments || 1
  const base = Math.floor(total / count)
  return Array.from({ length: count }, (_, index) => base + (index < total % count ? 1 : 0))
}

export async function orderResources(orders: Order[], includeAccount = false) {
  const items = orders.length
    ? await OrderItem.query()
        .whereIn(
          'order_id',
          orders.map((order) => order.id)
        )
        .orderBy('id')
    : []
  const references = await commerceReferences(
    includeAccount ? orders.map((order) => order.userId) : [],
    items.map((item) => item.bookId)
  )
  return orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    ...(includeAccount && { account: references.accounts.get(order.userId) ?? null }),
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentInstallments: order.paymentInstallments ?? 1,
    payments: paymentAmounts(order.totalAmount, order.paymentInstallments),
    totalAmount: Number(order.totalAmount),
    refundReason: order.refundReason,
    createdAt: order.createdAt.toISO(),
    updatedAt: order.updatedAt.toISO(),
    items: items
      .filter((item) => item.orderId === order.id)
      .map((item) => ({
        id: item.id,
        bookId: item.bookId,
        unitPrice: Number(item.unitPrice),
        bookTitle: references.books.get(item.bookId)?.title ?? null,
        ...(includeAccount && { book: references.books.get(item.bookId) ?? null }),
      })),
  }))
}
type OrderResource = Awaited<ReturnType<typeof orderResources>>[number]
export default class OrderTransformer extends BaseTransformer<OrderResource> {
  toObject() {
    return this.resource
  }
}
