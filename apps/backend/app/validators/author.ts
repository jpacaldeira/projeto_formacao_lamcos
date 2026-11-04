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
  name: name().optional(),
  ...optionalFields(),
})
