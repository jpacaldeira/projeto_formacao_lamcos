import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import type User from '#models/user'

export default class RoleMiddleware {
  async handle({ auth, response }: HttpContext, next: NextFn, options: { allow: User['role'][] }) {
    if (!options.allow.includes(auth.getUserOrFail().role)) {
      return response.forbidden({
        code: 'ROLE_ACCESS_DENIED',
        message: 'Seu perfil não pode realizar esta operação.',
      })
    }
    return next()
  }
}
