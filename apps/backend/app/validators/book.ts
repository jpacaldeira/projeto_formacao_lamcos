import vine from '@vinejs/vine'
import { ebookMaxSizeMb } from '#config/uploads'

export const BOOK_FORMATS = ['epub', 'pdf'] as const
export const BOOK_STATUSES = ['draft', 'published', 'unavailable'] as const

export const bookCoverValidator = vine.create({
  cover: vine.file({ size: '2mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] }),
})

export const bookEbookValidator = vine.create({
  ebook: vine.file({ size: `${ebookMaxSizeMb}mb`, extnames: ['pdf', 'epub'] }),
})

const title = () => vine.string().trim().minLength(1).maxLength(255)
const synopsis = () => vine.string().trim().minLength(1)
const positiveId = () => vine.number().min(1).max(2_147_483_647).withoutDecimals()
const relationId = () => vine.number({ strict: true }).min(1).max(2_147_483_647).withoutDecimals()
const pageCount = () => vine.number().min(1).max(2_147_483_647).withoutDecimals()
const publicationYear = () => vine.number().min(1).max(32_767).withoutDecimals()
const money = () => vine.number().min(0).max(999_999.99).decimal([0, 2])

const optionalRelations = () => ({
  authorIds: vine
    .array(relationId())
    .distinct()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  categoryIds: vine
    .array(relationId())
    .distinct()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
})

export const createBookValidator = vine.create({
  isbn: vine.string().trim().minLength(1).maxLength(20).nullable().optional(),
  title: title(),
  subtitle: vine.string().trim().maxLength(255).nullable().optional(),
  synopsis: synopsis(),
  language: vine.string().trim().minLength(1).maxLength(10),
  pageCount: pageCount(),
  publicationYear: publicationYear(),
  publisher: vine.string().trim().minLength(1).maxLength(255),
  price: money(),
  promoPrice: money().nullable().optional(),
  format: vine.enum(BOOK_FORMATS).nullable().optional(),
  status: vine.enum(BOOK_STATUSES),
  ...optionalRelations(),
})

export const updateBookValidator = vine.create({
  isbn: vine.string().trim().minLength(1).maxLength(20).nullable().optional(),
  title: title()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  subtitle: vine.string().trim().maxLength(255).nullable().optional(),
  synopsis: synopsis()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  language: vine
    .string()
    .trim()
    .minLength(1)
    .maxLength(10)
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  pageCount: pageCount()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  publicationYear: publicationYear()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  publisher: vine
    .string()
    .trim()
    .minLength(1)
    .maxLength(255)
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  price: money()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  promoPrice: money().nullable().optional(),
  format: vine.enum(BOOK_FORMATS).nullable().optional(),
  status: vine
    .enum(BOOK_STATUSES)
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  ...optionalRelations(),
})

export const listBooksValidator = vine.create({
  page: vine.number().min(1).max(2_147_483_647).withoutDecimals().optional(),
  perPage: vine.number().min(1).max(100).withoutDecimals().optional(),
  search: vine.string().trim().maxLength(255).optional(),
  deleted: vine.boolean().optional(),
  status: vine.enum(BOOK_STATUSES).optional(),
  format: vine.enum(BOOK_FORMATS).optional(),
  authorId: positiveId().optional(),
  categoryId: positiveId().optional(),
})

export const blockBookAccessValidator = vine.create({
  reason: vine.string().trim().minLength(1).maxLength(500),
})

export const bookIdValidator = vine.create({
  id: positiveId(),
})
