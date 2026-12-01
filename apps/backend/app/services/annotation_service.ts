import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type { Infer } from '@vinejs/vine/types'
import Annotation from '#models/annotation'
import License from '#models/license'
import { CommerceError } from '#exceptions/commerce_error'
import { readingWriteTime } from '#services/reading_time'
import {
  createAnnotationValidator,
  type updateAnnotationValidator,
  type listAnnotationsValidator,
} from '#validators/annotation'

async function withAccess<T>(
  userId: number,
  bookId: number,
  write: boolean,
  work: (trx: TransactionClientContract) => Promise<T>
) {
  return db.transaction(async (trx) => {
    if (write) {
      // Mesma ordem do comércio/progresso: dono, licença, recurso pessoal.
      // NO KEY UPDATE permite as leituras KEY SHARE das FKs da auditoria.
      const result = await trx.rawQuery(
        'SELECT id, is_active FROM users WHERE id = ? FOR NO KEY UPDATE',
        [userId]
      )
      const owner = result.rows[0] as { is_active: boolean } | undefined
      if (!owner?.is_active)
        throw new CommerceError('ACCOUNT_INACTIVE', 'Esta conta está inativa.', 403)
    }
    const license = await License.query({ client: trx })
      .where({ userId, bookId, status: 'active' })
      .forShare()
      .first()
    if (!license)
      throw new CommerceError(
        'LIBRARY_BOOK_NOT_FOUND',
        'Livro não encontrado na sua biblioteca.',
        404
      )
    // Sem filtro do catálogo ou verificação física do e-book: a licença preserva o acesso.
    return work(trx)
  })
}
function missing(): never {
  throw new CommerceError('ANNOTATION_NOT_FOUND', 'Marcação não encontrada.', 404)
}
function values(input: Infer<typeof createAnnotationValidator>) {
  const data = {
    ...input,
    endPosition: input.endPosition ?? null,
    highlightedText: input.highlightedText ?? null,
    note: input.note ?? null,
  }
  if (data.type === 'highlight' && (!data.endPosition || !data.highlightedText))
    throw new CommerceError(
      'ANNOTATION_HIGHLIGHT_REQUIRED',
      'Destaques exigem posição final e trecho destacado.',
      422
    )
  if (data.type === 'bookmark' && (data.endPosition !== null || data.highlightedText !== null))
    throw new CommerceError(
      'ANNOTATION_BOOKMARK_FIELDS',
      'Marcadores não possuem posição final nem trecho destacado.',
      422
    )
  return data
}

async function assertUniqueHighlight(
  trx: TransactionClientContract,
  userId: number,
  bookId: number,
  data: ReturnType<typeof values>,
  excludeId?: number
) {
  if (data.type !== 'highlight' || !data.endPosition) return
  const query = Annotation.query({ client: trx }).where({
    userId,
    bookId,
    type: 'highlight',
    startPosition: data.startPosition,
    endPosition: data.endPosition,
  })
  if (excludeId !== undefined) query.whereNot('id', excludeId)
  if (await query.first())
    throw new CommerceError('HIGHLIGHT_ALREADY_EXISTS', 'Este trecho já está destacado.', 409)
}

export default class AnnotationService {
  static async index(
    userId: number,
    bookId: number,
    filters: Infer<typeof listAnnotationsValidator>
  ) {
    return withAccess(userId, bookId, false, async (trx) => {
      const query = Annotation.query({ client: trx })
        .where({ userId, bookId })
        .orderBy('id', 'desc')
      if (filters.type) query.where('type', filters.type)
      return query.paginate(filters.page ?? 1, filters.perPage ?? 20)
    })
  }

  static async show(userId: number, bookId: number, id: number) {
    return withAccess(userId, bookId, false, async (trx) => {
      const annotation = await Annotation.query({ client: trx })
        .where({ userId, bookId, id })
        .first()
      return annotation ?? missing()
    })
  }

  static async create(
    userId: number,
    bookId: number,
    input: Infer<typeof createAnnotationValidator>
  ) {
    return withAccess(userId, bookId, true, async (trx) => {
      const data = values(input)
      await assertUniqueHighlight(trx, userId, bookId, data)
      return Annotation.create({ ...data, userId, bookId }, { client: trx })
    })
  }

  static async update(
    userId: number,
    bookId: number,
    id: number,
    input: Infer<typeof updateAnnotationValidator>
  ) {
    return withAccess(userId, bookId, true, async (trx) => {
      const annotation = await Annotation.query({ client: trx })
        .where({ userId, bookId, id })
        .forUpdate()
        .first()
      if (!annotation) return missing()
      const { capturedAt, ...changes } = input
      const writtenAt = readingWriteTime(capturedAt, 'INVALID_ANNOTATION_TIME')
      if (capturedAt && writtenAt.toMillis() <= annotation.updatedAt.toMillis()) return annotation
      // Validar o estado completo impede que um PATCH deixe um destaque incompleto.
      const merged = await createAnnotationValidator.validate({
        type: annotation.type,
        startPosition: annotation.startPosition,
        color: annotation.color,
        endPosition: annotation.endPosition,
        highlightedText: annotation.highlightedText,
        note: annotation.note,
        ...changes,
      })
      const data = values(merged)
      if (
        data.type !== annotation.type ||
        data.startPosition !== annotation.startPosition ||
        data.endPosition !== annotation.endPosition
      )
        await assertUniqueHighlight(trx, userId, bookId, data, id)
      // Clientes antigos omitem o horário. Neles vale a ordem de chegada, sem recuar o relógio.
      const updatedAt =
        !capturedAt && writtenAt <= annotation.updatedAt
          ? annotation.updatedAt.plus({ milliseconds: 1 })
          : writtenAt
      annotation.merge({ ...data, updatedAt })
      await annotation.save()
      return annotation
    })
  }

  static async destroy(userId: number, bookId: number, id: number) {
    return withAccess(userId, bookId, true, async (trx) => {
      const annotation = await Annotation.query({ client: trx })
        .where({ userId, bookId, id })
        .forUpdate()
        .first()
      if (!annotation) return missing()
      await annotation.delete()
    })
  }
}
