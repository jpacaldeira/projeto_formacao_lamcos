import { ApiError, requestApi, type ApiPage } from './api'
import type { Account, Session } from './account'

export type PaymentMethod = 'pix' | 'card'
export type Outcome = 'approved' | 'refused'
export type OrderStatus = 'pending' | 'paid' | 'refused' | 'cancelled' | 'refunded'

export type Order = {
  id: number
  userId: number
  orderNumber: string
  status: OrderStatus
  createdAt: string
  paymentMethod: PaymentMethod
  paymentInstallments: number
  payments: number[]
  totalAmount: number
  items: { id: number; bookId: number; unitPrice: number; bookTitle?: string | null }[]
}

const creating = new Set<number>()

export function canBuy(account: Account) {
  return account.role === 'reader' || account.role === 'admin'
}

export async function openOrder(session: Session, bookIds: number[], payment: PaymentMethod, installments: number) {
  const { token, user } = session
  if (creating.has(user.id)) throw new Error('Já estamos preparando um pedido. Aguarde um instante.')
  creating.add(user.id)
  try {
    const count = payment === 'pix' ? 1 : installments
    const ids = new Set(bookIds)
    let page = 1
    while (true) {
      const found = await requestApi<ApiPage<Order>>(
        '/orders?status=pending&perPage=100&userId=' + user.id + '&page=' + page,
        { token },
      )
      const existing = found.data.find((order) =>
        order.userId === user.id && order.paymentMethod === payment && order.paymentInstallments === count &&
        order.items.length === ids.size && order.items.every(({ bookId }) => ids.has(bookId)),
      )
      if (existing) return existing
      if (page >= found.metadata.lastPage) break
      page++
    }
    const result = await requestApi<{ data: Order }>('/orders', {
      method: 'POST',
      body: { bookIds, paymentMethod: payment, ...(payment === 'card' && { paymentInstallments: count }) },
      token,
    })
    return result.data
  } finally {
    creating.delete(user.id)
  }
}

export async function getOrderHistory(session: Session, page: number, signal: AbortSignal) {
  const { user, token } = session
  const result = await requestApi<ApiPage<Order>>('/orders?perPage=20&userId=' + user.id + '&page=' + page, {
    token, signal,
  })
  return { ...result, data: result.data.filter(({ userId }) => userId === user.id) }
}

export async function getOwnOrder(id: number, session: Session, signal?: AbortSignal) {
  const result = await requestApi<{ data: Order }>('/orders/' + id, { token: session.token, signal })
  if (result.data.userId !== session.user.id) throw new ApiError(404, 'Pedido não encontrado na sua conta.')
  return result.data
}

export async function updateOrder(id: number, session: Session, action: Outcome | 'cancel') {
  const cancelled = action === 'cancel'
  const result = await requestApi<{ data: Order }>('/orders/' + id + (cancelled ? '/cancel' : '/simulate-payment'), {
    method: 'POST',
    token: session.token,
    ...(cancelled ? {} : { body: { outcome: action } }),
  })
  return result.data
}

export const orderStatusLabel: Record<OrderStatus, string> = {
  pending: 'Aguardando pagamento',
  paid: 'Pagamento aprovado',
  refused: 'Pagamento recusado',
  cancelled: 'Pedido cancelado',
  refunded: 'Pedido reembolsado',
}
