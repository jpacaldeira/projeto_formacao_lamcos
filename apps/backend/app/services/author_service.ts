import Author from '#models/author'
import { recordAudit } from '#services/audit_service'
import type { createAuthorValidator, updateAuthorValidator } from '#validators/author'
import type { Infer } from '@vinejs/vine/types'
import db from '@adonisjs/lucid/services/db'
import { normalizeCatalogText, normalizedCatalogColumn } from '#services/catalog_text'

export class AuthorHasBooksError extends Error {}

export default class AuthorService {
  static async matchNames(names: string[]) {
    const keysByName = new Map(names.map((name) => {
      const normalized = normalizeCatalogText(name)
      const parts = normalized.split(',').map((part) => part.trim())
      const keys = parts.length === 2 && parts.every(Boolean)
        ? [normalized, parts.reverse().join(' ')]
        : [normalized]
      return [name, keys]
    }))
    const keys = [...new Set([...keysByName.values()].flat())]
    const authors = keys.length ? await Author.query()
      .select('id', 'name')
      .whereRaw(`${normalizedCatalogColumn('name')} = ANY(?)`, [keys]) : []
    const matches = new Map<number, { id: number; name: string }>()
    const unresolvedAuthors: string[] = []
    for (const [name, candidates] of keysByName) {
      const found = authors.filter((author) => candidates.includes(normalizeCatalogText(author.name)))
      if (found.length === 1) {
        const { id, name: authorName } = found[0]
        matches.set(id, { id, name: authorName })
      } else {
        unresolvedAuthors.push(name)
      }
    }
    return { matchedAuthors: [...matches.values()], unresolvedAuthors }
  }

  static async create(data: Infer<typeof createAuthorValidator>, userId: number) {
    return db.transaction(async (trx) => {
      const author = await Author.create(data, { client: trx })
      await recordAudit(trx, {
        userId,
        action: 'create',
        entityType: 'authors',
        entityId: author.id,
        oldValues: null,
        newValues: author.toJSON(),
      })
      return author
    })
  }

  static async update(id: number, data: Infer<typeof updateAuthorValidator>, userId: number) {
    return db.transaction(async (trx) => {
      const author = await Author.query({ client: trx }).where('id', id).forUpdate().first()
      if (!author) return null

      const oldValues = author.toJSON()
      author.merge(data)
      await author.save()
      await recordAudit(trx, {
        userId,
        action: 'update',
        entityType: 'authors',
        entityId: author.id,
        oldValues,
        newValues: author.toJSON(),
      })
      return author
    })
  }

  static async destroy(id: number, userId: number) {
    return db.transaction(async (trx) => {
      const author = await Author.query({ client: trx }).where('id', id).forUpdate().first()
      if (!author) return null

      const oldValues = author.toJSON()
      const photoPath = author.photoPath
      // A FK de author_book impede a exclusão quando houver livros vinculados.
      try {
        await author.delete()
      } catch (error) {
        if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          (error.code === '23503' || error.code === '23001')
        ) {
          throw new AuthorHasBooksError('Autor possui vínculos que impedem a exclusão.', {
            cause: error,
          })
        }
        throw error
      }
      await recordAudit(trx, {
        userId,
        action: 'delete',
        entityType: 'authors',
        entityId: id,
        oldValues,
        newValues: null,
      })
      return { photoPath }
    })
  }

  static async updatePhoto(id: number, photoPath: string | null, userId: number) {
    return db.transaction(async (trx) => {
      const author = await Author.query({ client: trx }).where('id', id).forUpdate().first()
      if (!author) return null

      const previousPhotoPath = author.photoPath
      if (previousPhotoPath === photoPath) return { author, previousPhotoPath: null }

      const oldValues = author.toJSON()
      author.photoPath = photoPath
      await author.save()
      await recordAudit(trx, {
        userId,
        action: 'update',
        entityType: 'authors',
        entityId: id,
        oldValues,
        newValues: author.toJSON(),
      })
      return { author, previousPhotoPath }
    })
  }

  static async duplicateWarnings(author: Author) {
    const duplicate = await Author.query()
      .whereRaw('LOWER(TRIM(name)) = LOWER(TRIM(?))', [author.name])
      .whereNot('id', author.id)
      .first()

    return duplicate
      ? [
          {
            code: 'POSSIBLE_DUPLICATE_AUTHOR',
            message: 'Já existe outro autor com esse nome. Confira se são pessoas diferentes.',
          },
        ]
      : []
  }
}
