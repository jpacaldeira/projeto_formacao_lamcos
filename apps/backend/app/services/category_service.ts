import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type { Infer } from '@vinejs/vine/types'
import db from '@adonisjs/lucid/services/db'
import Category from '#models/category'
import { recordAudit } from '#services/audit_service'
import { slugifyCategoryName } from '#services/category_slug'
import type { createCategoryValidator, updateCategoryValidator } from '#validators/category'

export type CategoryConflictCode =
  | 'CATEGORY_NAME_CONFLICT'
  | 'CATEGORY_SLUG_CONFLICT'
  | 'CATEGORY_PARENT_INVALID'
  | 'CATEGORY_HAS_CHILDREN'
  | 'CATEGORY_HAS_BOOKS'

export class CategoryServiceError extends Error {
  constructor(readonly code: CategoryConflictCode) {
    super(code)
    this.name = 'CategoryServiceError'
  }
}

type DatabaseErrorFields = {
  code?: unknown
  constraint?: unknown
  cause?: unknown
}

export default class CategoryService {
  static async create(
    data: Infer<typeof createCategoryValidator>,
    userId: number
  ): Promise<Category> {
    try {
      return await db.transaction(async (trx) => {
        const parentId = data.parentId ?? null
        if (parentId !== null) {
          const parent = await Category.query({ client: trx })
            .where('id', parentId)
            .forUpdate()
            .first()

          if (!parent || parent.parentId !== null) {
            throw new CategoryServiceError('CATEGORY_PARENT_INVALID')
          }
        }

        const slug = data.slug ?? (await this.availableSlug(data.name, trx))
        const category = await Category.create(
          {
            name: data.name,
            slug,
            description: data.description ?? null,
            parentId,
            displayOrder: data.displayOrder ?? 0,
          },
          { client: trx }
        )

        await recordAudit(trx, {
          userId,
          action: 'create',
          entityType: 'categories',
          entityId: category.id,
          oldValues: null,
          newValues: category.toJSON(),
        })

        return category
      })
    } catch (error) {
      this.rethrowUniqueConflict(error)
    }
  }

  static async update(
    id: number,
    data: Infer<typeof updateCategoryValidator>,
    userId: number
  ): Promise<Category | null> {
    try {
      return await db.transaction(async (trx) => {
        const requestedParentId = data.parentId
        const lockIds =
          requestedParentId !== undefined && requestedParentId !== null && requestedParentId !== id
            ? [id, requestedParentId].sort((left, right) => left - right)
            : [id]
        const lockedCategories = await Category.query({ client: trx })
          .whereIn('id', lockIds)
          .orderBy('id', 'asc')
          .forUpdate()
        const category = lockedCategories.find((item) => item.id === id)
        if (!category) return null

        if (requestedParentId !== undefined && requestedParentId !== null) {
          if (requestedParentId === id) {
            throw new CategoryServiceError('CATEGORY_PARENT_INVALID')
          }

          const parent = lockedCategories.find((item) => item.id === requestedParentId)
          if (!parent || parent.parentId !== null) {
            throw new CategoryServiceError('CATEGORY_PARENT_INVALID')
          }

          if (category.parentId === null) {
            const child = await Category.query({ client: trx }).where('parentId', id).first()
            if (child) {
              throw new CategoryServiceError('CATEGORY_PARENT_INVALID')
            }
          }
        }

        const oldValues = category.toJSON()
        if (data.name !== undefined) category.name = data.name
        if (data.slug !== undefined) category.slug = data.slug
        if (data.description !== undefined) category.description = data.description
        if (data.parentId !== undefined) category.parentId = data.parentId
        if (data.displayOrder !== undefined) category.displayOrder = data.displayOrder

        await category.save()
        await recordAudit(trx, {
          userId,
          action: 'update',
          entityType: 'categories',
          entityId: category.id,
          oldValues,
          newValues: category.toJSON(),
        })

        return category
      })
    } catch (error) {
      this.rethrowUniqueConflict(error)
    }
  }

  static async destroy(id: number, userId: number): Promise<boolean> {
    try {
      return await db.transaction(async (trx) => {
        const category = await Category.query({ client: trx }).where('id', id).forUpdate().first()
        if (!category) return false

        const child = await Category.query({ client: trx }).where('parentId', id).first()
        if (child) {
          throw new CategoryServiceError('CATEGORY_HAS_CHILDREN')
        }

        const oldValues = category.toJSON()
        await category.delete()
        await recordAudit(trx, {
          userId,
          action: 'delete',
          entityType: 'categories',
          entityId: id,
          oldValues,
          newValues: null,
        })

        return true
      })
    } catch (error) {
      const { code, constraint } = this.databaseErrorFields(error)
      if (code === '23503' || code === '23001') {
        if (constraint?.includes('categories_parent_id')) {
          throw new CategoryServiceError('CATEGORY_HAS_CHILDREN')
        }
        if (constraint === 'category_book_category_id_foreign') {
          throw new CategoryServiceError('CATEGORY_HAS_BOOKS')
        }
      }
      throw error
    }
  }

  private static async availableSlug(
    name: string,
    trx: TransactionClientContract
  ): Promise<string> {
    const base = slugifyCategoryName(name)
    let candidate = base
    let suffix = 2

    while (await Category.query({ client: trx }).where('slug', candidate).first()) {
      const tail = `-${suffix}`
      candidate = `${base.slice(0, 255 - tail.length).replace(/-+$/g, '')}${tail}`
      suffix += 1
    }

    return candidate
  }

  private static rethrowUniqueConflict(error: unknown): never {
    const { code, constraint } = this.databaseErrorFields(error)
    if (code === '23505') {
      if (constraint === 'categories_name_lower_unique') {
        throw new CategoryServiceError('CATEGORY_NAME_CONFLICT')
      }
      if (constraint === 'categories_slug_unique') {
        throw new CategoryServiceError('CATEGORY_SLUG_CONFLICT')
      }
    }
    throw error
  }

  private static databaseErrorFields(error: unknown): {
    code?: string
    constraint?: string
  } {
    let current: unknown = error
    let code: string | undefined
    let constraint: string | undefined
    const visited = new Set<object>()

    while (current && typeof current === 'object' && !visited.has(current)) {
      visited.add(current)
      const fields = current as DatabaseErrorFields
      if (!code && typeof fields.code === 'string') code = fields.code
      if (!constraint && typeof fields.constraint === 'string') constraint = fields.constraint
      current = fields.cause
    }

    return { code, constraint }
  }
}
