import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type { Infer } from '@vinejs/vine/types'
import Book from '#models/book'
import License from '#models/license'
import ReadingProgress from '#models/reading_progress'
import { CommerceError } from '#exceptions/commerce_error'
import { readingWriteTime } from '#services/reading_time'
import type { saveReadingProgressValidator } from '#validators/reading_progress'

const cfiAssertion = String.raw`\[(?:\^[^\x00-\x1f]|[^[\]^\x00-\x1f])*\]`
const cfiStep = String.raw`/[1-9]\d*(?:${cfiAssertion})?`
const epubLocation = new RegExp(
  String.raw`^epubcfi\((?:${cfiStep})+(?:!(?:(?:${cfiStep})+|/))*(?::\d+(?:${cfiAssertion})?)?\)$`,
  'u'
)

function validPosition(position: string, format: Book['format']) {
  if (format !== 'pdf' && epubLocation.test(position)) return true
  if (format === 'epub') return false
  // Positions recorded before the unified readers may contain only the page number.
  const page = /^(?:page:)?([1-9]\d*)$/.exec(position)?.[1]
  return page !== undefined && Number.isSafeInteger(Number(page))
}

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
      const book = await Book.query({ client: trx })
        .select('format')
        .where('id', bookId)
        .firstOrFail()
      if (!validPosition(input.position, book.format))
        throw new CommerceError(
          'INVALID_READING_POSITION',
          'A posição informada não é válida para o formato do livro.',
          422
        )
      const capturedAt = readingWriteTime(input.capturedAt, 'INVALID_PROGRESS_TIME')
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
