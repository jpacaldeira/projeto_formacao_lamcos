import type { HttpContext } from '@adonisjs/core/http'
import type { ResponseStream } from '@adonisjs/core/types/http'

export type ApiError = { code: string; message: string }

export const internalApiError: ApiError = {
  code: 'INTERNAL_ERROR',
  message: 'Não foi possível concluir a solicitação.',
}

export function streamApiFile(
  response: HttpContext['response'],
  stream: ResponseStream,
  missing: ApiError
) {
  // O Adonis só chama este callback se ainda puder enviar os cabeçalhos.
  return response.stream(stream, (error) => {
    response
      .removeHeader('Content-Length')
      .removeHeader('Content-Disposition')
      .removeHeader('Content-Range')
      .removeHeader('Accept-Ranges')
      .type('json')

    return error.code === 'ENOENT'
      ? [JSON.stringify(missing), 404]
      : [JSON.stringify(internalApiError), 500]
  })
}
