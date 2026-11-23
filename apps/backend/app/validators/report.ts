import vine from '@vinejs/vine'
import { DateTime } from 'luxon'

export const reportZone = 'America/Sao_Paulo'

const date = () =>
  vine
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
const id = () => vine.number().min(1).max(2_147_483_647).withoutDecimals()

export const salesReportValidator = vine.create({
  from: date(),
  to: date(),
  categoryId: id().optional(),
  sort: vine.enum(['quantity', 'revenue']).optional(),
})

export const ratingReportValidator = vine.create({
  page: id().optional(),
  perPage: vine.number().min(1).max(100).withoutDecimals().optional(),
})

export function reportPeriod({ from, to }: { from?: string; to?: string }) {
  const end = to
    ? DateTime.fromISO(to, { zone: reportZone }).startOf('day')
    : DateTime.now().setZone(reportZone).startOf('day')
  const start = from
    ? DateTime.fromISO(from, { zone: reportZone }).startOf('day')
    : end.minus({ days: 29 })
  if (!start.isValid || !end.isValid || start > end || start.year < 1 || end.year < 1) return null
  return {
    from: start.toISODate()!,
    to: end.toISODate()!,
  }
}
