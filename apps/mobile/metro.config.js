const { getDefaultConfig } = require('expo/metro-config')
const { Readable } = require('node:stream')
const { pipeline } = require('node:stream/promises')

const config = getDefaultConfig(__dirname)
const backend = 'http://127.0.0.1:3333'
const prefix = '/orelha-dev'
const publicRead = /^\/(?:api\/v1\/(?:catalog\/(?:books(?:\/[1-9]\d*(?:\/reviews)?)?|authors|categories)|readers\/[1-9]\d*(?:\/avatar)?)|uploads\/(?:book-covers|authors)\/[\w.-]+)$/

const readerAssets = /^\/leitor\/(?:mobile(?:\.js|\.css|-annotations\.js)?|fflate\.js|epub-reader\.js|engine\/(?:reader-engine\.js|pdf(?:\.worker|\.renderer)?\.mjs|epub\.min\.js|jszip\.min\.js)|pdf-assets\/(?:cmaps|standard_fonts|wasm)\/[\w.-]+\.(?:bcmap|pfb|ttf|wasm))$/
const libraryPath = /^\/api\/v1\/library\/[1-9]\d*(?:\/(access|file|progress))?$/
const annotationPath = /^\/api\/v1\/library\/[1-9]\d*\/annotations(?:\/([1-9]\d*))?$/
const reviewPath = /^\/api\/v1\/library\/[1-9]\d*\/review$/
const avatarPath = /^\/api\/v1\/users\/[1-9]\d*\/avatar$/
const orderPath = /^\/api\/v1\/orders\/[1-9]\d*(?:\/(simulate-payment|cancel))?$/
const accountRoutes = new Map([
  ['/api/v1/orders', { methods: ['GET', 'POST'], auth: true, body: 'POST' }],
  ['/api/v1/auth/login', { methods: ['POST'], body: true }],
  ['/api/v1/auth/signup', { methods: ['POST'], body: true }],
  ['/api/v1/account/profile', { methods: ['GET', 'PATCH'], auth: true, body: 'PATCH' }],
  ['/api/v1/account/password', { methods: ['POST'], auth: true, body: true }],
  ['/api/v1/account/logout', { methods: ['POST'], auth: true }],
  ['/api/v1/library', { methods: ['GET'], auth: true }],
])
const readingRoutes = {
  details: { methods: ['GET'], auth: true },
  access: { methods: ['POST'], auth: true },
  file: { methods: ['GET', 'HEAD'], auth: true, file: true },
  progress: { methods: ['PUT'], auth: true, body: true },
}
const orderRoutes = {
  details: { methods: ['GET'], auth: true },
  'simulate-payment': { methods: ['POST'], auth: true, body: true },
  cancel: { methods: ['POST'], auth: true },
}
const maxJsonBytes = 16384
// Um destaque pode conter até 10 mil caracteres, incluindo caracteres multibyte.
const maxAnnotationJsonBytes = 65536

async function apiRelay(request, response, next) {
  if (!request.url?.startsWith(prefix + '/')) return next()

  let destination
  try {
    destination = new URL(request.url.slice(prefix.length), backend)
  } catch {
    response.writeHead(400).end()
    return
  }
  const readerRoute = libraryPath.exec(destination.pathname)
  const orderRoute = orderPath.exec(destination.pathname)
  const annotationRoute = annotationPath.exec(destination.pathname)
  const route = accountRoutes.get(destination.pathname) ??
    (reviewPath.test(destination.pathname)
      ? { methods: ['GET', 'POST', 'PATCH', 'DELETE'], auth: true, body: ['POST', 'PATCH'] }
      : undefined) ??
    (avatarPath.test(destination.pathname)
      ? { methods: ['GET', 'POST', 'DELETE'], auth: true, multipart: request.method === 'POST' }
      : undefined) ??
    (readerRoute ? readingRoutes[readerRoute[1] || 'details'] : undefined) ??
    (annotationRoute ? (annotationRoute[1] ? { methods: ['DELETE'], auth: true }
      : { methods: ['GET', 'POST'], auth: true, body: 'POST' }) : undefined) ??
    (orderRoute ? orderRoutes[orderRoute[1] || 'details'] : undefined) ??
    (publicRead.test(destination.pathname) || readerAssets.test(destination.pathname) ? { methods: ['GET'] } : undefined)
  if (destination.origin !== backend || !route) {
    response.writeHead(404).end()
    return
  }
  if (!route.methods.includes(request.method)) {
    response.writeHead(405, { Allow: route.methods.join(', ') }).end()
    return
  }
  const hasBody = route.body === true || route.body === request.method || route.body?.includes?.(request.method)
  const contentType = request.headers['content-type']
  if (route.multipart && !/^multipart\/form-data\s*;\s*boundary=/i.test(contentType ?? '')) {
    response.writeHead(415).end()
    return
  }
  if (hasBody && request.headers['content-type']?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
    response.writeHead(415).end()
    return
  }

  const controller = new AbortController()
  response.on('close', () => controller.abort())
  try {
    const headers = {}
    if (route.auth && request.headers.authorization) {
      headers.authorization = request.headers.authorization
    }
    if (route.file) {
      headers['accept-encoding'] = 'identity'
      if (request.headers.range) headers.range = request.headers.range
    }
    let body
    if (hasBody || route.multipart) {
      headers['content-type'] = route.multipart ? contentType : 'application/json'
      const limit = route.multipart ? 2 * 1024 * 1024 + 8192 : annotationRoute ? maxAnnotationJsonBytes : maxJsonBytes
      const chunks = []
      let bytes = 0
      for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        bytes += chunk.length
        if (bytes > limit) {
          response.writeHead(413).end()
          request.resume()
          return
        }
        chunks.push(chunk)
      }
      body = Buffer.concat(chunks, bytes)
    }
    const upstream = await fetch(destination, {
      method: request.method,
      headers,
      body,
      redirect: 'error',
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(route.file ? 120000 : 10000)]),
    })
    const responseHeaders = ['content-type', 'retry-after', 'x-request-id', 'content-security-policy', 'x-frame-options', 'x-content-type-options']
    if (route.file) responseHeaders.push('content-range', 'content-length', 'accept-ranges')
    for (const name of responseHeaders) {
      const value = upstream.headers.get(name)
      if (value) response.setHeader(name, value)
    }
    response.setHeader('cache-control', 'no-store')
    response.statusCode = upstream.status
    if (upstream.body) await pipeline(Readable.fromWeb(upstream.body), response)
    else response.end()
  } catch {
    if (response.destroyed) return
    if (response.headersSent) {
      response.destroy()
      return
    }
    response.writeHead(502, { 'content-type': 'application/json; charset=utf-8' })
      .end(JSON.stringify({ message: 'A API local da Orelha está indisponível.' }))
  }
}

// O Expo SDK 58 integra o middleware do projeto por este hook do Metro.
const enhance = config.server.enhanceMiddleware
config.server.enhanceMiddleware = (middleware, server) => {
  const nextHandler = enhance?.(middleware, server) ?? middleware
  return (request, response, next) => {
    void apiRelay(request, response, () => nextHandler(request, response, next))
  }
}

module.exports = config
