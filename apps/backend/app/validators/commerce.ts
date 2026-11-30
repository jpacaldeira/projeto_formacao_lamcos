import vine from '@vinejs/vine'

const id = () => vine.number().min(1).max(2_147_483_647).withoutDecimals()
const pagination = () => ({
  page: id().optional(),
  perPage: vine.number().min(1).max(100).withoutDecimals().optional(),
})
export const catalogSelectorValidator = vine.create({
  ...pagination(),
  search: vine.string().trim().maxLength(255).optional(),
})
export const commerceIdValidator = vine.create({ id: id() })
export const bookAccessValidator = vine.create({ bookId: id() })
export const createOrderValidator = vine.create({
  bookIds: vine
    .array(vine.number({ strict: true }).min(1).max(2_147_483_647).withoutDecimals())
    .minLength(1)
    .maxLength(100)
    .distinct(),
  paymentMethod: vine.enum(['card', 'pix']),
  paymentInstallments: vine.number({ strict: true }).withoutDecimals().min(1).max(3).optional(),
})
export const simulatePaymentValidator = vine.create({ outcome: vine.enum(['approved', 'refused']) })
export const refundValidator = vine.create({
  reason: vine.string().trim().minLength(1).maxLength(2000),
})
export const courtesyValidator = vine.create({ userId: id(), bookId: id() })
export const listOrdersValidator = vine.create({
  ...pagination(),
  userId: id().optional(),
  status: vine.enum(['pending', 'paid', 'refused', 'cancelled', 'refunded']).optional(),
})
export const listLicensesValidator = vine.create({
  ...pagination(),
  userId: id().optional(),
  bookId: id().optional(),
  status: vine.enum(['active', 'revoked']).optional(),
})
export const listLibraryValidator = vine.create({
  ...pagination(),
  includeReviews: vine.enum(['true']).optional(),
})
export const catalogValidator = vine.create({
  sort: vine.enum(['recent']).optional(),
  ...pagination(),
  search: vine.string().trim().maxLength(255).optional(),
  authorId: id().optional(),
  categoryId: id().optional(),
  minPrice: vine.number().min(0).max(999999.99).decimal([0, 2]).optional(),
  maxPrice: vine.number().min(0).max(999999.99).decimal([0, 2]).optional(),
})
