import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import ReportService from '#services/report_service'
import { ratingReportValidator, reportPeriod, salesReportValidator } from '#validators/report'

const centsForCsv = (cents: number) => (cents / 100).toFixed(2).replace('.', ',')

export default class ReportsController {
  async sales(ctx: HttpContext) {
    ctx.response.header('Cache-Control', 'private, no-store')
    const input = await ctx.request.validateUsing(salesReportValidator)
    const period = reportPeriod(input)
    if (!period) return this.invalidPeriod(ctx.response)
    return { data: await ReportService.sales({ ...period, categoryId: input.categoryId }) }
  }

  async csv(ctx: HttpContext) {
    ctx.response.header('Cache-Control', 'private, no-store')
    const input = await ctx.request.validateUsing(salesReportValidator)
    const period = reportPeriod(input)
    if (!period) return this.invalidPeriod(ctx.response)
    const { days } = await ReportService.sales({ ...period, categoryId: input.categoryId })
    const lines = [
      'Data;Pedidos;Pagos;Reembolsados;Receita bruta (R$);Reembolsos (R$);Ticket médio (R$)',
    ]
    for (const day of days) {
      lines.push(
        [
          day.day,
          day.orderCount,
          day.paidCount,
          day.refundedCount,
          centsForCsv(day.grossCents),
          centsForCsv(day.refundCents),
          centsForCsv(day.averageTicketCents),
        ].join(';')
      )
    }
    ctx.response.header('Content-Type', 'text/csv; charset=utf-8')
    ctx.response.header('Content-Disposition', 'attachment; filename="vendas.csv"')
    return ctx.response.send('\uFEFF' + lines.join('\r\n') + '\r\n')
  }

  async bestSellers(ctx: HttpContext) {
    ctx.response.header('Cache-Control', 'private, no-store')
    const input = await ctx.request.validateUsing(salesReportValidator)
    const period = reportPeriod(input)
    if (!period) return this.invalidPeriod(ctx.response)
    return {
      data: await ReportService.bestSellers(
        { ...period, categoryId: input.categoryId },
        input.sort ?? 'quantity'
      ),
    }
  }

  async reading({ response }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    return { data: await ReportService.reading() }
  }

  async ratings({ request, response }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const { page = 1, perPage = 20 } = await request.validateUsing(ratingReportValidator)
    const result = await db
      .from('books')
      .select('id', 'title', 'average_rating')
      .whereNotNull('average_rating')
      .orderBy('title')
      .orderBy('id')
      .paginate(page, perPage)
    return {
      data: result.all().map(({ id, title, average_rating }) => ({
        id,
        title,
        averageRating: Number(average_rating),
      })),
      metadata: result.getMeta(),
    }
  }

  private invalidPeriod(response: HttpContext['response']) {
    return response.unprocessableEntity({
      code: 'INVALID_REPORT_PERIOD',
      message: 'Informe datas válidas com início anterior ou igual ao fim.',
      fields: [],
    })
  }
}
