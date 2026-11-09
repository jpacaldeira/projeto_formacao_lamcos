import vine from '@vinejs/vine'
const id = () => vine.number().min(1).max(2_147_483_647).withoutDecimals()
const rating = () => vine.number({ strict: true }).min(1).max(5).withoutDecimals()
const comment = () => vine.string().trim().maxLength(1000).nullable().optional()
const pagination = () => ({
  page: id().optional(),
  perPage: vine.number().min(1).max(100).withoutDecimals().optional(),
})
export const reviewBookValidator = vine.create({ bookId: id() })
export const reviewIdValidator = vine.create({ id: id() })
export const createReviewValidator = vine.create({ rating: rating(), comment: comment() })
export const updateReviewValidator = vine.create({
  rating: rating()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  comment: comment(),
})
export const reviewPageValidator = vine.create(pagination())
export const listReviewsValidator = vine.create({
  ...pagination(),
  bookId: id().optional(),
  moderationStatus: vine.enum(['visible', 'hidden']).optional(),
})
export const hideReviewValidator = vine.create({
  reason: vine.string().trim().minLength(1).maxLength(2000),
})
