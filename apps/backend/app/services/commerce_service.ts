import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import drive from '@adonisjs/drive/services/main'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type User from '#models/user'
import Book from '#models/book'
import Order from '#models/order'
import OrderItem from '#models/order_item'
import License from '#models/license'
import { CommerceError } from '#exceptions/commerce_error'
import { recordAudit } from '#services/audit_service'

export type CommerceActor = Pick<User, 'id' | 'role'>
type Trx = TransactionClientContract
function requireRole(actor: CommerceActor, roles: User['role'][]) {
  if (!roles.includes(actor.role))
    throw new CommerceError(
      'ROLE_ACCESS_DENIED',
      'Seu perfil não pode realizar esta operação.',
      403
    )
}
function orderMissing(): never {
  throw new CommerceError('ORDER_NOT_FOUND', 'Pedido não encontrado.', 404)
}
function cents(value: string) {
  const [whole, fraction = ''] = value.split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}
function decimal(value: number) {
  return `${Math.floor(value / 100)}.${String(value % 100).padStart(2, '0')}`
}

async function lockUser(trx: Trx, userId: number, active = true) {
  // Serializa mutações do dono sem bloquear o KEY SHARE das FKs de auditoria.
  // Nenhum destes fluxos altera a chave primária de users.
  const result = await trx.rawQuery(
    'SELECT id, is_active FROM users WHERE id = ? FOR NO KEY UPDATE',
    [userId]
  )
  const owner = result.rows[0] as { id: number; is_active: boolean } | undefined
  if (!owner || (active && !owner.is_active))
    throw new CommerceError('USER_UNAVAILABLE', 'Usuário inexistente ou inativo.')
  return owner
}
async function purchasable(trx: Trx, bookIds: number[]) {
  const books = await Book.query({ client: trx }).whereIn('id', bookIds).orderBy('id').forUpdate()
  if (books.length !== bookIds.length)
    throw new CommerceError('BOOK_UNAVAILABLE', 'Um livro não está disponível para aquisição.')
  for (const book of books) {
    if (
      book.deletedAt ||
      book.status !== 'published' ||
      !book.coverPath ||
      !book.ebookPath ||
      !book.format ||
      !(await drive.use('ebooks').exists(book.ebookPath))
    ) {
      throw new CommerceError('BOOK_UNAVAILABLE', 'Um livro não está disponível para aquisição.')
    }
  }
  return books
}
async function assertNotOwned(trx: Trx, userId: number, bookIds: number[], includeRevoked = false) {
  const licenses = License.query({ client: trx })
    .where('user_id', userId)
    .whereIn('book_id', bookIds)
  if (!includeRevoked) licenses.where('status', 'active')
  const owned = await licenses.first()
  if (owned)
    throw new CommerceError(
      'BOOK_ALREADY_OWNED',
      'O usuário já possui licença ativa para um dos livros.'
    )
}
async function grant(
  trx: Trx,
  userId: number,
  bookId: number,
  origin: License['origin'],
  orderId: number | null,
  actorId: number
) {
  let license = await License.query({ client: trx }).where({ userId, bookId }).forUpdate().first()
  const oldValues = license?.toJSON() ?? null
  const values = {
    userId,
    bookId,
    origin,
    orderId,
    status: 'active' as const,
    grantedAt: DateTime.utc(),
    revokedAt: null,
  }
  if (license) {
    license.merge({ ...values, accessVersion: license.accessVersion + 1 })
    await license.save()
  } else license = await License.create({ ...values, accessVersion: 1 }, { client: trx })
  await recordAudit(trx, {
    userId: actorId,
    action: oldValues ? 'update' : 'create',
    entityType: 'licenses',
    entityId: license.id,
    oldValues,
    newValues: license.toJSON(),
  })
  return license
}
async function revoke(trx: Trx, license: License, actorId: number) {
  if (license.status === 'revoked') return license
  const oldValues = license.toJSON()
  license.merge({
    status: 'revoked',
    revokedAt: DateTime.utc(),
    accessVersion: license.accessVersion + 1,
  })
  await license.save()
  await recordAudit(trx, {
    userId: actorId,
    action: 'update',
    entityType: 'licenses',
    entityId: license.id,
    oldValues,
    newValues: license.toJSON(),
  })
  return license
}
async function auditOrder(
  trx: Trx,
  order: Order,
  actorId: number,
  oldValues: Record<string, unknown> | null
) {
  const items = await OrderItem.query({ client: trx }).where('order_id', order.id).orderBy('id')
  await recordAudit(trx, {
    userId: actorId,
    action: oldValues ? 'update' : 'create',
    entityType: 'orders',
    entityId: order.id,
    oldValues,
    newValues: { ...order.toJSON(), items: items.map((item) => item.toJSON()) },
  })
}

export default class CommerceService {
  static async create(
    actor: CommerceActor,
    input: {
      bookIds: number[]
      paymentMethod: Order['paymentMethod']
      paymentInstallments?: number
    },
    fixture?: Pick<Order, 'orderNumber' | 'createdAt'>
  ) {
    requireRole(actor, ['reader', 'admin'])
    const paymentInstallments = input.paymentInstallments ?? 1
    if (
      !Number.isInteger(paymentInstallments) ||
      paymentInstallments < 1 ||
      paymentInstallments > 3 ||
      (input.paymentMethod === 'pix' && paymentInstallments !== 1)
    )
      throw new CommerceError(
        'INVALID_PAYMENT_INSTALLMENTS',
        'Escolha de uma a três parcelas no cartão; PIX permite somente uma.',
        422
      )
    return db.transaction(async (trx) => {
      await lockUser(trx, actor.id)
      // O seeder retoma o mesmo pedido pelo número reservado, inclusive após uma interrupção.
      if (fixture) {
        const existing = await Order.query({ client: trx })
          .where('orderNumber', fixture.orderNumber)
          .first()
        if (existing) {
          if (existing.userId !== actor.id)
            throw new CommerceError(
              'DEMO_ORDER_ALREADY_ASSIGNED',
              'Este número de pedido de demonstração já pertence a outra conta.'
            )
          return existing
        }
      }
      const books = await purchasable(trx, input.bookIds)
      await assertNotOwned(trx, actor.id, input.bookIds, Boolean(fixture))
      const items = books.map((book) => ({
        bookId: book.id,
        unitPrice: decimal(cents(book.promoPrice ?? book.price)),
      }))
      const total = items.reduce((sum, item) => sum + cents(item.unitPrice), 0)
      if (total > 99_999_999)
        throw new CommerceError(
          'ORDER_TOTAL_TOO_LARGE',
          'O total excede o limite de 999999,99.',
          422
        )
      const order = await Order.create(
        {
          orderNumber:
            fixture?.orderNumber ?? `ORD-${randomUUID().replaceAll('-', '').slice(0, 24)}`,
          ...(fixture && { createdAt: fixture.createdAt }),
          userId: actor.id,
          status: 'pending',
          paymentMethod: input.paymentMethod,
          paymentInstallments,
          totalAmount: decimal(total),
          refundReason: null,
        },
        { client: trx }
      )
      await OrderItem.createMany(
        items.map((item) => ({ ...item, orderId: order.id })),
        { client: trx }
      )
      await auditOrder(trx, order, actor.id, null)
      return order
    })
  }

  private static async mutateOrder(
    actor: CommerceActor,
    id: number,
    own: boolean,
    operation: (trx: Trx, order: Order) => Promise<Order>
  ) {
    const reference = await Order.find(id)
    if (
      !reference ||
      (own && reference.userId !== actor.id) ||
      (actor.role === 'reader' && reference.userId !== actor.id)
    )
      orderMissing()
    return db.transaction(async (trx) => {
      await lockUser(trx, reference.userId, own)
      const order = await Order.query({ client: trx }).where('id', id).forUpdate().firstOrFail()
      return operation(trx, order)
    })
  }

  static async simulate(
    actor: CommerceActor,
    id: number,
    outcome: 'approved' | 'refused',
    options?: { preserveRevokedLicenses: true }
  ) {
    requireRole(actor, ['reader', 'admin'])
    return this.mutateOrder(actor, id, true, async (trx, order) => {
      const target = outcome === 'approved' ? 'paid' : 'refused'
      if (order.status === target) return order
      if (order.status !== 'pending')
        throw new CommerceError(
          'INVALID_ORDER_TRANSITION',
          'Somente pedidos pendentes podem ser confirmados.'
        )
      const oldValues = order.toJSON()
      if (target === 'paid') {
        const items = await OrderItem.query({ client: trx })
          .where('order_id', id)
          .orderBy('book_id')
        if (!items.length)
          throw new CommerceError('EMPTY_ORDER', 'Pedido sem itens não pode ser aprovado.')
        await purchasable(
          trx,
          items.map((item) => item.bookId)
        )
        await assertNotOwned(
          trx,
          order.userId,
          items.map((item) => item.bookId),
          options?.preserveRevokedLicenses
        )
        for (const item of items)
          await grant(trx, order.userId, item.bookId, 'purchase', id, actor.id)
      }
      order.status = target
      await order.save()
      await auditOrder(trx, order, actor.id, oldValues)
      return order
    })
  }

  static async cancel(actor: CommerceActor, id: number) {
    requireRole(actor, ['reader', 'admin', 'support'])
    return this.mutateOrder(actor, id, false, async (trx, order) => {
      if (order.status === 'cancelled') return order
      if (order.status !== 'pending')
        throw new CommerceError(
          'INVALID_ORDER_TRANSITION',
          'Somente pedidos pendentes podem ser cancelados.'
        )
      const oldValues = order.toJSON()
      order.status = 'cancelled'
      await order.save()
      await auditOrder(trx, order, actor.id, oldValues)
      return order
    })
  }

  static async refund(actor: CommerceActor, id: number, reason: string) {
    requireRole(actor, ['admin', 'support'])
    return this.mutateOrder(actor, id, false, async (trx, order) => {
      if (order.status === 'refunded') return order
      if (order.status !== 'paid')
        throw new CommerceError(
          'INVALID_ORDER_TRANSITION',
          'Somente pedidos pagos podem ser reembolsados.'
        )
      const oldValues = order.toJSON()
      const licenses = await License.query({ client: trx })
        .where('order_id', id)
        .where('origin', 'purchase')
        .orderBy('id')
        .forUpdate()
      for (const license of licenses) await revoke(trx, license, actor.id)
      order.merge({ status: 'refunded', refundReason: reason })
      await order.save()
      await auditOrder(trx, order, actor.id, oldValues)
      return order
    })
  }

  static async courtesy(actor: CommerceActor, userId: number, bookId: number) {
    requireRole(actor, ['admin'])
    return db.transaction(async (trx) => {
      await lockUser(trx, userId)
      await purchasable(trx, [bookId])
      await assertNotOwned(trx, userId, [bookId])
      return grant(trx, userId, bookId, 'courtesy', null, actor.id)
    })
  }

  static async revokeCourtesy(actor: CommerceActor, id: number) {
    requireRole(actor, ['admin'])
    const reference = await License.find(id)
    if (!reference) throw new CommerceError('LICENSE_NOT_FOUND', 'Licença não encontrada.', 404)
    return db.transaction(async (trx) => {
      await lockUser(trx, reference.userId, false)
      const license = await License.query({ client: trx }).where('id', id).forUpdate().firstOrFail()
      if (license.origin !== 'courtesy')
        throw new CommerceError(
          'PURCHASE_LICENSE_REQUIRES_REFUND',
          'Licenças de compra são revogadas pelo reembolso do pedido.'
        )
      return revoke(trx, license, actor.id)
    })
  }
}
