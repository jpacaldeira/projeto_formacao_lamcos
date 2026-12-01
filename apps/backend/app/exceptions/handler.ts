import app from '@adonisjs/core/services/app'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import type { HttpError } from '@adonisjs/core/types/http'
import { errors } from '@vinejs/vine'
import { UserError } from '#exceptions/user_error'
import { CommerceError, commerceError } from '#exceptions/commerce_error'
import { type ApiError, internalApiError } from '#exceptions/api_error'
import { safeLogError } from '#exceptions/logged_error'

const clientErrors: Partial<Record<number, ApiError>> = {
  400: { code: 'BAD_REQUEST', message: 'A solicitação é inválida.' },
  401: { code: 'UNAUTHENTICATED', message: 'Faça login para continuar.' },
  403: { code: 'FORBIDDEN', message: 'Você não tem permissão para esta ação.' },
  404: { code: 'NOT_FOUND', message: 'Recurso não encontrado.' },
  405: { code: 'METHOD_NOT_ALLOWED', message: 'Método HTTP não permitido para esta rota.' },
  409: { code: 'CONFLICT', message: 'A solicitação conflita com o estado atual do recurso.' },
  413: { code: 'PAYLOAD_TOO_LARGE', message: 'O conteúdo enviado excede o limite permitido.' },
  415: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'O tipo de conteúdo enviado não é aceito.' },
  422: { code: 'UNPROCESSABLE_ENTITY', message: 'Não foi possível processar os dados enviados.' },
  429: { code: 'RATE_LIMITED', message: 'Muitas solicitações. Tente novamente em instantes.' },
}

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
    const path = ctx.request.url()
    if (path !== '/api/v1' && !path.startsWith('/api/v1/')) {
      return super.handle(error, ctx)
    }

    if (error instanceof CommerceError) return commerceError(ctx.response, error)

    const httpError = this.toHttpError(error)
    const { response } = ctx
    let status = httpError.status
    if (typeof httpError.handle === 'function') {
      // O Adonis inicializa cabeçalhos como Retry-After antes de escrever o corpo.
      await httpError.handle(httpError, ctx)
      status = response.getStatus()
      if (status < 400) return
    }
    if (!response.isPending) return
    if (!Number.isInteger(status) || status < 400 || status > 599) status = 500

    response.removeHeader('Content-Length').removeHeader('Content-Disposition')
    return response.status(status).type('json').send(this.apiError(status, httpError))
  }

  private apiError(status: number, error: HttpError): ApiError {
    if (status >= 500) return internalApiError
    if (error.code === 'E_ROUTE_NOT_FOUND') {
      return { code: 'ROUTE_NOT_FOUND', message: 'Rota não encontrada.' }
    }
    if (error.code === 'E_INVALID_CREDENTIALS') {
      return { code: 'INVALID_CREDENTIALS', message: 'E-mail ou senha inválidos.' }
    }
    if (status === 400 && error instanceof SyntaxError && 'body' in error) {
      return { code: 'INVALID_JSON', message: 'Envie um JSON válido.' }
    }
    return (
      clientErrors[status] ?? {
        code: 'HTTP_ERROR',
        message: 'Não foi possível atender à solicitação.',
      }
    )
  }

  /**
   * The method is used to report error to the logging service or
   * the a third party error monitoring service.
   *
   * @note You should not attempt to send a response from this method.
   */
  async report(error: unknown, ctx: HttpContext) {
    const httpError = this.toHttpError(error)
    if (!this.shouldReport(httpError)) return

    ctx.logger.log(
      this.getErrorLogLevel(httpError),
      {
        ...this.context(ctx),
        ...safeLogError(httpError),
        status: httpError.status,
        method: ctx.request.method(),
        route: ctx.route?.pattern,
      },
      'Falha ao processar requisição HTTP.'
    )
  }
}
