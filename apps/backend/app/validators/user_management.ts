import vine from '@vinejs/vine'

export const USER_ROLES = ['admin', 'editor', 'support', 'reader'] as const
const id = () => vine.number().min(1).max(2_147_483_647).withoutDecimals()
const name = () => vine.string().trim().minLength(1).maxLength(255)
const email = () => vine.string().email().maxLength(254)
const password = () => vine.string().minLength(8).maxLength(32)

export const userIdValidator = vine.create({ id: id() })
export const listUsersValidator = vine.create({
  page: id().optional(),
  perPage: vine.number().min(1).max(100).withoutDecimals().optional(),
  search: vine.string().trim().maxLength(255).optional(),
  role: vine.enum(USER_ROLES).optional(),
  isActive: vine.boolean().optional(),
})
export const createUserValidator = vine.create({
  fullName: name(),
  email: email(),
  password: password(),
  passwordConfirmation: password().sameAs('password'),
  role: vine.enum(USER_ROLES).optional(),
  isActive: vine.boolean().optional(),
})
export const updateUserValidator = vine.create({
  fullName: name()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  email: email()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  role: vine
    .enum(USER_ROLES)
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  isActive: vine
    .boolean()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
})
export const updateProfileValidator = vine.create({
  fullName: name()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  email: email()
    .optional()
    .requiredWhen((field) => field.value !== undefined),
  currentPassword: vine.string().maxLength(32).optional(),
  favoriteBookId: id().nullable().optional(),
  favoriteAuthorId: id().nullable().optional(),
  isPublic: vine.boolean().optional(),
  showReadCount: vine.boolean().optional(),
})
export const changePasswordValidator = vine.create({
  currentPassword: vine.string().maxLength(32),
  password: password(),
  passwordConfirmation: password().sameAs('password'),
})
export const userAvatarValidator = vine.create({
  avatar: vine.file({ size: '2mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] }),
})
