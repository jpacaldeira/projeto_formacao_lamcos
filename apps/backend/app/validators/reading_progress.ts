import vine from '@vinejs/vine'

export const readingProgressBookValidator = vine.create({
  bookId: vine.number().min(1).max(2_147_483_647).withoutDecimals(),
})

export const saveReadingProgressValidator = vine.create({
  position: vine.string().trim().minLength(1).maxLength(2048),
  percentage: vine.number({ strict: true }).min(0).max(100).decimal([0, 2]),
  lastDevice: vine.string().trim().minLength(1).maxLength(50),
  capturedAt: vine
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
    .optional(),
})
