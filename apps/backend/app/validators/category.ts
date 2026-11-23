import vine from '@vinejs/vine'

const name = () => vine.string().trim().minLength(1).maxLength(255)

const slug = () =>
  vine
    .string()
    .trim()
    .maxLength(255)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)

const optionalFields = () => ({
  slug: slug().optional(),
  description: vine.string().trim().nullable().optional(),
  parentId: vine.number().min(1).max(2_147_483_647).withoutDecimals().nullable().optional(),
  displayOrder: vine.number().min(0).max(2_147_483_647).withoutDecimals().optional(),
})

export const createCategoryValidator = vine.create({
  name: name(),
  ...optionalFields(),
})

export const updateCategoryValidator = vine.create({
  name: name()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  ...optionalFields(),
})

export const listCategoriesValidator = vine.create({
  page: vine.number().min(1).max(2_147_483_647).withoutDecimals().optional(),
  perPage: vine.number().min(1).max(100).withoutDecimals().optional(),
  search: vine.string().trim().maxLength(255).optional(),
  rootOnly: vine.boolean().optional(),
})

export const categoryIdValidator = vine.create({
  id: vine.number().min(1).max(2_147_483_647).withoutDecimals(),
})
