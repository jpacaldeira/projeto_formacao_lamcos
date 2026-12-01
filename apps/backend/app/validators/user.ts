import vine from '@vinejs/vine'

/**
 * Formato de nome e e-mail compartilhado com a gestão de contas.
 */
export const emailField = () => vine.string().trim().toLowerCase().email().maxLength(254)
export const fullNameField = () => vine.string().trim().minLength(1).maxLength(255)
const password = () => vine.string().minLength(8).maxLength(32)

/**
 * Validator to use when performing self-signup
 */
export const signupValidator = vine.create({
  fullName: fullNameField(),
  email: emailField().unique({ table: 'users', column: 'email' }),
  password: password(),
  passwordConfirmation: password().sameAs('password'),
})

/**
 * Validator to use before validating user credentials
 * during login
 */
export const loginValidator = vine.create({
  email: emailField(),
  password: vine.string(),
})
