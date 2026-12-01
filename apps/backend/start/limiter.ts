import { createHash } from 'node:crypto'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import limiter from '@adonisjs/limiter/services/main'

export async function loginIpThrottle({ request }: HttpContext, next: NextFn) {
  // O teto geral não escreve cabeçalhos sobre a resposta do limite por conta.
  await limiter.use({ requests: 50, duration: '1 minute' }).consume(`login_ip:${request.ip()}`)
  return next()
}

export const loginThrottle = limiter.define('login', ({ request }) => {
  const input: unknown = request.input('email')
  const email = typeof input === 'string' ? input.trim().toLowerCase() : ''
  const account = createHash('sha256')
    .update(email.length <= 254 ? email : '')
    .digest('hex')
  return limiter.allowRequests(5).every('1 minute').usingKey(`${request.ip()}:${account}`)
})
