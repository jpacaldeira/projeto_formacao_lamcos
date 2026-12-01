import { DateTime } from 'luxon'
import { CommerceError } from '#exceptions/commerce_error'

export function readingWriteTime(capturedAt: string | undefined, code: string) {
  const now = DateTime.utc()
  if (!capturedAt) return now

  const writtenAt = DateTime.fromISO(capturedAt, { zone: 'utc' })
  if (!writtenAt.isValid || writtenAt.toMillis() > now.toMillis() + 30_000)
    throw new CommerceError(
      code,
      'Horário da alteração inválido. Reabra o livro para sincronizar.',
      422
    )
  return writtenAt
}
