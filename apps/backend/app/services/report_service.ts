import db from '@adonisjs/lucid/services/db'
import { reportZone } from '#validators/report'

type SalesFilter = {
  from: string
  to: string
  categoryId?: number
}

type SalesDay = {
  day: string
  orderCount: number
  paidCount: number
  refundedCount: number
  grossCents: number
  refundCents: number
}

function ticket(grossCents: number, paidCount: number, refundedCount: number) {
  const approved = paidCount + refundedCount
  return approved ? Math.round(grossCents / approved) : 0
}

function scope(filter: SalesFilter) {
  return [
    filter.from,
    reportZone,
    filter.to,
    reportZone,
    filter.categoryId ?? null,
    filter.categoryId ?? null,
  ]
}

const saleConditions = `
  WHERE sale.created_at >= (?::date::timestamp AT TIME ZONE ?)
    AND sale.created_at < ((?::date + 1)::timestamp AT TIME ZONE ?)
    AND (?::integer IS NULL OR EXISTS (
      SELECT 1 FROM category_book AS link
      WHERE link.book_id = item.book_id AND link.category_id = ?
    ))
`

export default class ReportService {
  static async sales(filter: SalesFilter) {
    const result = await db.rawQuery(
      `
      WITH matched_orders AS (
        SELECT sale.id, sale.status, (sale.created_at AT TIME ZONE ?)::date AS day,
          SUM(item.unit_price) * 100 AS amount_cents
        FROM order_items AS item JOIN orders AS sale ON sale.id = item.order_id
        ${saleConditions}
        GROUP BY sale.id, sale.status, sale.created_at
      )
      SELECT to_char(day, 'YYYY-MM-DD') AS day,
        COUNT(*)::integer AS "orderCount",
        COUNT(*) FILTER (WHERE status = 'paid')::integer AS "paidCount",
        COUNT(*) FILTER (WHERE status = 'refunded')::integer AS "refundedCount",
        COALESCE(SUM(amount_cents) FILTER (WHERE status IN ('paid', 'refunded')), 0) AS "grossCents",
        COALESCE(SUM(amount_cents) FILTER (WHERE status = 'refunded'), 0) AS "refundCents"
      FROM matched_orders GROUP BY day ORDER BY day
    `,
      [reportZone, ...scope(filter)]
    )

    const days = (result.rows as SalesDay[]).map((row) => ({
      ...row,
      grossCents: Number(row.grossCents),
      refundCents: Number(row.refundCents),
      averageTicketCents: ticket(Number(row.grossCents), row.paidCount, row.refundedCount),
    }))
    const summary = days.reduce(
      (total, day) => ({
        orderCount: total.orderCount + day.orderCount,
        paidCount: total.paidCount + day.paidCount,
        refundedCount: total.refundedCount + day.refundedCount,
        grossCents: total.grossCents + day.grossCents,
        refundCents: total.refundCents + day.refundCents,
      }),
      { orderCount: 0, paidCount: 0, refundedCount: 0, grossCents: 0, refundCents: 0 }
    )
    return {
      from: filter.from,
      to: filter.to,
      ...summary,
      averageTicketCents: ticket(summary.grossCents, summary.paidCount, summary.refundedCount),
      days,
    }
  }

  static async bestSellers(filter: SalesFilter, sort: 'quantity' | 'revenue') {
    const order = sort === 'revenue' ? 'revenue DESC, quantity DESC' : 'quantity DESC, revenue DESC'
    const { rows } = await db.rawQuery(
      `
      SELECT item.book_id AS "bookId", MAX(book.title) AS title,
        COUNT(*)::integer AS quantity, SUM(item.unit_price) * 100 AS revenue
      FROM order_items AS item
      JOIN orders AS sale ON sale.id = item.order_id
      JOIN books AS book ON book.id = item.book_id
      ${saleConditions}
      AND sale.status = 'paid'
      GROUP BY item.book_id
      ORDER BY ${order}, item.book_id ASC
      LIMIT 50
    `,
      scope(filter)
    )
    return (rows as { bookId: number; title: string; quantity: number; revenue: string }[]).map(
      ({ revenue, ...row }) => ({ ...row, revenueCents: Number(revenue) })
    )
  }

  static async reading() {
    const recent =
      "progress.updated_at >= CURRENT_TIMESTAMP - INTERVAL '30 days' AND progress.updated_at <= CURRENT_TIMESTAMP"
    const [readers, ranking] = await Promise.all([
      db.rawQuery(`
        SELECT COUNT(DISTINCT progress.user_id)::integer AS "activeReaders"
        FROM reading_progress AS progress
        WHERE ${recent}
      `),
      db.rawQuery(`
        SELECT progress.book_id AS "bookId", MAX(book.title) AS title,
          COUNT(*)::integer AS readers,
          ROUND(AVG(progress.percentage), 2) AS "averagePercentage"
        FROM reading_progress AS progress JOIN books AS book ON book.id = progress.book_id
        WHERE ${recent}
        GROUP BY progress.book_id
        ORDER BY readers DESC, "averagePercentage" DESC, progress.book_id ASC
        LIMIT 50
      `),
    ])
    return {
      activeReaders: Number(readers.rows[0].activeReaders),
      books: (
        ranking.rows as {
          bookId: number
          title: string
          readers: number
          averagePercentage: string
        }[]
      ).map((book) => ({ ...book, averagePercentage: Number(book.averagePercentage) })),
    }
  }
}
