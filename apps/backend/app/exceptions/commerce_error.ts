import type { HttpContext } from '@adonisjs/core/http'

export class CommerceError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: 403 | 404 | 409 | 422 = 409
  ) {
    super(message)
    this.name = 'CommerceError'
  }
}
export function commerceError(response: HttpContext['response'], error: unknown) {
  if (error instanceof CommerceError) {
    const payload = { code: error.code, message: error.message }
    if (error.status === 403) return response.forbidden(payload)
    if (error.status === 404) return response.notFound(payload)
    if (error.status === 422) return response.unprocessableEntity(payload)
    return response.conflict(payload)
  }
  throw error
}
