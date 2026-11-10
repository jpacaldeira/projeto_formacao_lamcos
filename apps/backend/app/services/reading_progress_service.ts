import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type { Infer } from '@vinejs/vine/types'
import License from '#models/license'
import ReadingProgress from '#models/reading_progress'
import { CommerceError } from '#exceptions/commerce_error'
import type { saveReadingProgressValidator } from '#validators/reading_progress'

async function requireLicense(trx: TransactionClientContract, userId: number, bookId: number) {
  // O lock mantém a licença válida até a transação terminar, inclusive contra revogação.
  const license = await License.query({ client: trx })
    .where({ userId, bookId, status: 'active' })
    .forShare()
    .first()
  if (!license) {
    throw new CommerceError(
      'LIBRARY_BOOK_NOT_FOUND',
      'Livro não encontrado na sua biblioteca.',
      404
    )
  }
}

export default class ReadingProgressService {
  static async show(userId: number, bookId: number) {
    return db.transaction(async (trx) => {
      await requireLicense(trx, userId, bookId)
      return ReadingProgress.query({ client: trx }).where({ userId, bookId }).first()
    })
  }

  static async save(
    userId: number,
    bookId: number,
    input: Infer<typeof saveReadingProgressValidator>
  ): Promise<ReadingProgress> {
    return db.transaction(async (trx) => {
      // Mesma ordem do comércio: dono antes de licença. Serializa também a primeira gravação
      // e aguarda eventual reembolso, sem bloquear o KEY SHARE das FKs de auditoria.
      const result = await trx.rawQuery(
        'SELECT id, is_active FROM users WHERE id = ? FOR NO KEY UPDATE',
        [userId]
      )
      const owner = result.rows[0] as { id: number; is_active: boolean } | undefined
      if (!owner?.is_active) {
        throw new CommerceError('ACCOUNT_INACTIVE', 'Esta conta está inativa.', 403)
      }
      await requireLicense(trx, userId, bookId)
      // Sem filtrar books.status/deleted_at nem exigir arquivo em disco: a licença
      // preserva o direito de leitura, mesmo se o catálogo ou o armazenamento mudar.
      const capturedAt = input.capturedAt
        ? DateTime.fromISO(input.capturedAt).toUTC()
        : DateTime.utc()
      if (!capturedAt.isValid || capturedAt.toMillis() > Date.now() + 30000)
        throw new CommerceError(
          'INVALID_PROGRESS_TIME',
          'Horário de leitura inválido. Reabra o livro para sincronizar.',
          422
        )
      if (input.capturedAt) {
        const existing = await ReadingProgress.query({ client: trx })
          .where({ userId, bookId })
          .forUpdate()
          .first()
        // Mantém a posição mais recente mesmo quando keepalive/autosave chegam fora de ordem.
        if (existing && capturedAt.toMillis() <= existing.updatedAt.toMillis()) return existing
      }
      return ReadingProgress.updateOrCreate(
        { userId, bookId },
        {
          position: input.position,
          percentage: input.percentage.toFixed(2),
          lastDevice: input.lastDevice,
          updatedAt: capturedAt,
        },
        { client: trx }
      )
    })
  }
}
