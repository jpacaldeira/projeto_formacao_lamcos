import vine from '@vinejs/vine'
import { capturedAtField } from '#validators/reading_time'

const id = () => vine.number().min(1).max(2_147_483_647).withoutDecimals()
const type = () => vine.enum(['bookmark', 'highlight'])
const position = () => vine.string().trim().minLength(1).maxLength(2048)
const color = () =>
  vine
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/)
const nullableFields = () => ({
  endPosition: position().nullable().optional(),
  highlightedText: vine.string().trim().minLength(1).maxLength(10000).nullable().optional(),
  note: vine.string().trim().minLength(1).maxLength(2000).nullable().optional(),
})

export const annotationBookValidator = vine.create({ bookId: id() })
export const annotationIdValidator = vine.create({ bookId: id(), id: id() })
export const createAnnotationValidator = vine.create({
  type: type(),
  startPosition: position(),
  color: color(),
  ...nullableFields(),
})
export const updateAnnotationValidator = vine.create({
  capturedAt: capturedAtField(),
  type: type()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  startPosition: position()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  color: color()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  ...nullableFields(),
})
export const listAnnotationsValidator = vine.create({
  page: id().optional(),
  perPage: vine.number().min(1).max(100).withoutDecimals().optional(),
  type: type().optional(),
})
