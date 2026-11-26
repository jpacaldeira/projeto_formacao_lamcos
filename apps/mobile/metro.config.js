const { getDefaultConfig } = require('expo/metro-config')
const { Readable } = require('node:stream')
const { pipeline } = require('node:stream/promises')

const config = getDefaultConfig(__dirname)
const backend = 'http://127.0.0.1:3333'
const prefix = '/orelha-dev'
const publicRead = /^\/(?:api\/v1\/catalog\/books(?:\/[1-9]\d*)?|uploads\/book-covers\/[\w.-]+)$/

async function catalogRelay(request, response, next) {
  if (!request.url?.startsWith(prefix + '/')) return next()

  let destination
  try {
    destination = new URL(request.url.slice(prefix.length), backend)
  } catch {
    response.writeHead(400).end()
    return
  }
  if (destination.origin !== backend || !publicRead.test(destination.pathname)) {
    response.writeHead(404).end()
    return
  }
  if (request.method !== 'GET') {
    response.writeHead(405, { Allow: 'GET' }).end()
    return
  }

  const controller = new AbortController()
  response.on('close', () => controller.abort())
  try {
    const upstream = await fetch(destination, {
      redirect: 'error',
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
    })
    const contentType = upstream.headers.get('content-type')
    if (contentType) response.setHeader('content-type', contentType)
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
    void catalogRelay(request, response, () => nextHandler(request, response, next))
  }
}

module.exports = config
