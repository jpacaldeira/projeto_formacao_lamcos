import type { HttpContext } from '@adonisjs/core/http'
import Order from '#models/order'
import CommerceService from '#services/commerce_service'
import OrderTransformer, { orderResources } from '#transformers/order_transformer'
import {
  commerceIdValidator,
  createOrderValidator,
  listOrdersValidator,
  refundValidator,
  simulatePaymentValidator,
} from '#validators/commerce'
import { commerceError } from '#exceptions/commerce_error'

export default class OrdersController {
  async index({ request, auth, serialize }: HttpContext) {
    const filters = await request.validateUsing(listOrdersValidator)
    const actor = auth.getUserOrFail()
    const query = Order.query().orderBy('id', 'desc')
    if (actor.role === 'reader') query.where('user_id', actor.id)
    else if (filters.userId) query.where('user_id', filters.userId)
    if (filters.status) query.where('status', filters.status)
    const orders = await query.paginate(filters.page ?? 1, filters.perPage ?? 20)
    orders.baseUrl('/api/v1/orders')
    orders.queryString({
      perPage: filters.perPage ?? 20,
      ...(filters.status ? { status: filters.status } : {}),
      ...(actor.role !== 'reader' && filters.userId ? { userId: filters.userId } : {}),
    })
    return serialize(
      OrderTransformer.paginate(await orderResources(orders.all(), actor.role !== 'reader'), orders.getMeta())
    )
  }
  async show({ params, auth, response, serialize }: HttpContext) {
    const { id } = await commerceIdValidator.validate(params)
    const actor = auth.getUserOrFail()
    const query = Order.query().where('id', id)
    if (actor.role === 'reader') query.where('user_id', actor.id)
    const order = await query.first()
    if (!order)
      return response.notFound({ code: 'ORDER_NOT_FOUND', message: 'Pedido não encontrado.' })
    const resources = await orderResources([order], actor.role !== 'reader')
    return serialize(OrderTransformer.transform(resources[0]))
  }
  async store({ request, auth, response, serialize }: HttpContext) {
    const input = await request.validateUsing(createOrderValidator)
    try {
      const order = await CommerceService.create(auth.getUserOrFail(), input)
      const resources = await orderResources([order])
      return response.created(await serialize(OrderTransformer.transform(resources[0])))
    } catch (error) {
      return commerceError(response, error)
    }
  }
  async simulate(ctx: HttpContext) {
    const { id } = await commerceIdValidator.validate(ctx.params)
    const { outcome } = await ctx.request.validateUsing(simulatePaymentValidator)
    try {
      return await this.resource(
        ctx,
        await CommerceService.simulate(ctx.auth.getUserOrFail(), id, outcome)
      )
    } catch (error) {
      return commerceError(ctx.response, error)
    }
  }
  async cancel(ctx: HttpContext) {
    const { id } = await commerceIdValidator.validate(ctx.params)
    try {
      return await this.resource(ctx, await CommerceService.cancel(ctx.auth.getUserOrFail(), id))
    } catch (error) {
      return commerceError(ctx.response, error)
    }
  }
  async refund(ctx: HttpContext) {
    const { id } = await commerceIdValidator.validate(ctx.params)
    const { reason } = await ctx.request.validateUsing(refundValidator)
    try {
      return await this.resource(
        ctx,
        await CommerceService.refund(ctx.auth.getUserOrFail(), id, reason)
      )
    } catch (error) {
      return commerceError(ctx.response, error)
    }
  }
  private async resource(ctx: HttpContext, order: Order) {
    const resources = await orderResources([order], ctx.auth.getUserOrFail().role !== 'reader')
    return ctx.serialize(OrderTransformer.transform(resources[0]))
  }
}
