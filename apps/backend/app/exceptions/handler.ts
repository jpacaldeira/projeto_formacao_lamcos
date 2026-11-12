import app from '@adonisjs/core/services/app'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import { errors } from '@vinejs/vine'
import { UserError } from '#exceptions/user_error'

export default class HttpExceptionHandler extends ExceptionHandler {
  /**
   * In debug mode, the exception handler will display verbose errors
   * with pretty printed stack traces.
   */
  protected debug = !app.inProduction

  /**
   * The method is used for handling errors and returning
   * response to the client
   */
  async handle(error: unknown, ctx: HttpContext) {
    if (error instanceof errors.E_VALIDATION_ERROR) {
      return ctx.response.unprocessableEntity({
        code: 'VALIDATION_ERROR',
        message: 'Confira os dados enviados.',
        fields: error.messages,
      })
    }
    if (error instanceof UserError) {
      return ctx.response.status(error.status).send({
        code: error.code,
        message: error.message,
        fields: error.fields,
      })
    }
    // A consulta de unicidade do validator não elimina a corrida entre dois cadastros.
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505' &&
      'constraint' in error &&
      error.constraint === 'users_email_unique'
    ) {
      return ctx.response.unprocessableEntity({
        code: 'VALIDATION_ERROR',
        message: 'Confira os dados enviados.',
        fields: [
          { field: 'email', rule: 'database.unique', message: 'Este e-mail já está em uso.' },
        ],
      })
    }
    return super.handle(error, ctx)
  }

  /**
   * The method is used to report error to the logging service or
   * the a third party error monitoring service.
   *
   * @note You should not attempt to send a response from this method.
   */
  async report(error: unknown, ctx: HttpContext) {
    return super.report(error, ctx)
  }
}
