import limiter from '@adonisjs/limiter/services/main'

// Conta todas as requisições de login por IP, inclusive as bem-sucedidas.
export const loginThrottle = limiter.define('login', () => {
  return limiter.allowRequests(5).every('1 minute')
})
