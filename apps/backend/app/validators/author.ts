import vine from '@vinejs/vine'

const name = () => vine.string().trim().minLength(1).maxLength(255)

const optionalFields = () => ({
  bio: vine.string().trim().nullable().optional(),
  nationality: vine.string().trim().maxLength(100).nullable().optional(),
  birthDate: vine
    .date({ formats: ['YYYY-MM-DD'] })
    .nullable()
    .optional(),
})

export const createAuthorValidator = vine.create({
  name: name(),
  ...optionalFields(),
})

export const updateAuthorValidator = vine.create({
  name: name()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  ...optionalFields(),
})

export const listAuthorsValidator = vine.create({
  page: vine.number().min(1).max(2_147_483_647).withoutDecimals().optional(),
  perPage: vine.number().min(1).max(100).withoutDecimals().optional(),
  search: vine.string().trim().maxLength(255).optional(),
})

export const authorIdValidator = vine.create({
  id: vine.number().min(1).max(2_147_483_647).withoutDecimals(),
})

export const authorPhotoValidator = vine.create({
  photo: vine.file({ size: '2mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] }),
})
