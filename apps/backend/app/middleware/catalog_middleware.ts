import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class CatalogMiddleware {
  async handle({ auth, response }: HttpContext, next: NextFn) {
    const user = auth.getUserOrFail()

    if (!['admin', 'editor'].includes(user.role)) {
      return response.forbidden({
        code: 'CATALOG_ACCESS_DENIED',
        message: 'Somente administradores e editores podem gerenciar o catálogo.',
      })
    }

    return next()
  }
}
