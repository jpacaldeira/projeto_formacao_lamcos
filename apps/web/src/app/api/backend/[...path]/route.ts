import { NextRequest, NextResponse } from 'next/server'
import { accessCookie, backendUrl } from '@/lib/backend'

export const dynamic = 'force-dynamic'
const publicPaths =
  /^(auth\/(login|signup)|catalog\/(books(?:\/\d+(?:\/reviews)?)?|authors|categories)|readers\/\d+(?:\/avatar)?|media\/(authors|book-covers)\/[\w.-]+)$/
const privatePaths =
  /^(account\/(profile|password|logout)|orders(?:\/\d+(?:\/(simulate-payment|cancel))?)?|library(?:\/\d+(?:\/(access|file|progress|review|annotations(?:\/\d+)?))?)?|users\/\d+\/avatar)$/
const catalogCollection = /^(authors|categories|books)$/
const catalogRecord = /^(authors|categories|books)\/[1-9]\d*$/
const catalogMedia = /^(books\/(ebook-metadata|[1-9]\d*\/(cover|ebook))|authors\/[1-9]\d*\/photo)$/
const bookAction = /^books\/[1-9]\d*\/(restore|block-access|unblock-access)$/
const reviewAction = /^reviews\/[1-9]\d*\/(hide|restore)$/
const staffRead = /^(users|licenses|reviews|reports\/(sales(?:\.csv)?|best-sellers|reading|ratings))$/
const staffAction = /^(orders\/[1-9]\d*\/refund|licenses\/(courtesy|[1-9]\d*\/revoke))$/

async function forward(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const segments = (await context.params).path
  if (!segments.length || segments.some((p) => !p || p === '.' || p === '..' || /[\\/?#%]/.test(p)))
    return NextResponse.json({ message: 'Rota inválida.' }, { status: 404 })
  const path = segments.join('/')
  const method = request.method
  const isCatalogMedia = catalogMedia.test(path)
  const adminRequest =
    (catalogCollection.test(path) && ['GET', 'POST'].includes(method)) ||
    (catalogRecord.test(path) && ['PATCH', 'DELETE'].includes(method)) ||
    (/^categories\/[1-9]\d*$/.test(path) && method === 'GET') ||
    (isCatalogMedia && (method === 'POST' || (method === 'DELETE' && path !== 'books/ebook-metadata'))) ||
    ((staffRead.test(path) || path === 'books/upload-limits') && method === 'GET') ||
    ((bookAction.test(path) || reviewAction.test(path) || staffAction.test(path) || path === 'users') && method === 'POST') ||
    (/^users\/[1-9]\d*$/.test(path) && method === 'PATCH')
  if (!publicPaths.test(path) && !privatePaths.test(path) && !adminRequest)
    return NextResponse.json({ message: 'Rota não encontrada.' }, { status: 404 })
  const mutation = !['GET', 'HEAD'].includes(request.method)
  const origin = request.headers.get('origin')
  if (mutation) {
    const fetchSite = request.headers.get('sec-fetch-site')
    if (fetchSite === 'cross-site' || fetchSite === 'same-site')
      return NextResponse.json({ message: 'Origem da solicitação inválida.' }, { status: 403 })
    // A different site needs CORS permission to send this header. This route grants none.
    const webRequest =
      request.headers.get('x-orelha-request') === '1' &&
      (fetchSite === null || fetchSite === 'same-origin')
    let fromCodespace = false
    const { CODESPACES, CODESPACE_NAME, GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN, PORT } =
      process.env
    // The tunnel can present an internal Host to Next while the browser uses the HTTPS URL.
    if (CODESPACES === 'true' && CODESPACE_NAME && GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN) {
      const codespaceHost = `${CODESPACE_NAME}-${PORT ?? '3000'}.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`
      fromCodespace = origin === `https://${codespaceHost}`
    }
    const host =
      request.headers.get('x-forwarded-host')?.split(',')[0].trim() ??
      request.headers.get('host') ??
      request.nextUrl.host
    let valid = false
    try {
      valid =
        !!origin &&
        new URL(origin).host === host &&
        ['http:', 'https:'].includes(new URL(origin).protocol)
    } catch {}
    if (!webRequest && !valid && !fromCodespace)
      return NextResponse.json({ message: 'Origem da solicitação inválida.' }, { status: 403 })
  }
  const token = request.cookies.get(accessCookie)?.value
  if (!publicPaths.test(path) && !token)
    return NextResponse.json({ message: 'Entre na sua conta para continuar.' }, { status: 401 })
  const backendPath = path.startsWith('media/') ? '/uploads/' + path.slice(6) : '/api/v1/' + path
  const target = backendUrl(backendPath)
  target.search = request.nextUrl.search
  const headers = new Headers({ Accept: request.headers.get('accept') ?? 'application/json' })
  if (token && !path.startsWith('auth/')) headers.set('Authorization', `Bearer ${token}`)
  for (const name of ['content-type', 'range', 'if-range']) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }
  const clear = (response: NextResponse) => {
    response.cookies.set(accessCookie, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 })
    return response
  }
  try {
    const upload = isCatalogMedia && method === 'POST'
    const upstream = await fetch(target, {
      method,
      headers,
      body: upload ? request.body : mutation ? await request.arrayBuffer() : undefined,
      ...(upload ? { duplex: 'half' as const } : {}),
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(upload ? 120000 : 30000),
    })
    const outgoing = new Headers({
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    for (const name of [
      'content-type',
      'content-disposition',
      'content-length',
      'content-range',
      'accept-ranges',
      'retry-after',
      'x-ratelimit-limit',
      'x-ratelimit-remaining',
      'x-ratelimit-reset',
    ]) {
      const value = upstream.headers.get(name)
      if (value) outgoing.set(name, value)
    }
    const login = path === 'auth/login' || path === 'auth/signup'
    if (login && upstream.ok) {
      const raw = await upstream.json()
      const result = raw.data ?? raw
      if (typeof result.token !== 'string' || !result.user)
        return NextResponse.json({ message: 'Resposta de autenticação inválida.' }, { status: 502 })
      const response = NextResponse.json(
        { data: { user: result.user } },
        { headers: { 'Cache-Control': 'no-store' } },
      )
      response.cookies.set(accessCookie, result.token, {
        httpOnly: true,
        sameSite: 'lax',
        secure:
          origin?.startsWith('https://') === true ||
          request.nextUrl.protocol === 'https:' ||
          request.headers.get('x-forwarded-proto') === 'https',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      })
      return response
    }
    if (upstream.status >= 500 || (upstream.status >= 300 && upstream.status < 400)) {
      const result = NextResponse.json(
        { message: 'A API não conseguiu concluir a solicitação. Tente novamente.' },
        { status: upstream.status >= 500 ? upstream.status : 502 },
      )
      return path === 'account/logout' ? clear(result) : result
    }
    const response = new NextResponse(
      request.method === 'HEAD' || upstream.status === 204 ? null : upstream.body,
      { status: upstream.status, headers: outgoing },
    )
    return path === 'account/logout' || (path === 'account/password' && upstream.ok)
      ? clear(response)
      : response
  } catch {
    const response = NextResponse.json(
      { message: 'Não foi possível conectar à API. Confira se o backend está iniciado.' },
      { status: 502 },
    )
    return path === 'account/logout' ? clear(response) : response
  }
}
export {
  forward as GET,
  forward as POST,
  forward as PATCH,
  forward as PUT,
  forward as DELETE,
  forward as HEAD,
}
