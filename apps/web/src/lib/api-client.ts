let sessionGeneration = 0
export const getSessionGeneration = () => sessionGeneration
export function beginSession() {
  ++sessionGeneration
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('orelha:session-starting'))
}
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
  }
}
export function payload<T>(body: unknown): T {
  return (
    body && typeof body === 'object' && 'data' in body ? (body as { data: unknown }).data : body
  ) as T
}
export async function api<T = unknown>(
  path: string,
  options: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const generation = sessionGeneration
  const { json, ...init } = options
  const headers = new Headers(init.headers)
  const method = init.method?.toUpperCase() ?? 'GET'
  if (method !== 'GET' && method !== 'HEAD') headers.set('X-Orelha-Request', '1')
  if (json !== undefined) headers.set('Content-Type', 'application/json')
  let response: Response
  try {
    response = await fetch('/api/backend' + path, {
      ...init,
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
      body: json !== undefined ? JSON.stringify(json) : init.body,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError('Não foi possível conectar. Verifique sua conexão e tente novamente.', 0)
  }
  const raw = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    const field = raw?.fields?.[0]?.message ?? raw?.errors?.[0]?.message
    const message =
      typeof field === 'string'
        ? field
        : typeof raw?.message === 'string'
          ? raw.message
          : 'Não foi possível concluir a solicitação.'
    if (
      response.status === 401 &&
      generation === sessionGeneration &&
      typeof window !== 'undefined'
    )
      window.dispatchEvent(new Event('orelha:session-expired'))
    throw new ApiError(
      response.status === 401 ? 'Sua sessão terminou. Entre novamente.' : message,
      response.status,
    )
  }
  return raw as T
}
export async function listAll<T>(path: string, signal?: AbortSignal): Promise<T[]> {
  const result: T[] = []
  for (let page = 1; page <= 100; page++) {
    const body = await api<{
      data: T[]
      meta?: { lastPage?: number }
      metadata?: { lastPage?: number }
    }>(`${path}${path.includes('?') ? '&' : '?'}page=${page}&perPage=100`, { signal })
    if (!Array.isArray(body.data)) throw new ApiError('A API retornou uma lista inválida.', 502)
    result.push(...body.data)
    const lastPage = body.meta?.lastPage ?? body.metadata?.lastPage
    if (!lastPage || page >= lastPage) return result
  }
  throw new ApiError('Há muitos resultados. Refine a pesquisa.', 422)
}
export function assetUrl(raw?: string | null): string {
  if (!raw) return ''
  if (raw.startsWith('/api/v1/')) return '/api/backend/' + raw.slice(8)
  try {
    const url = new URL(raw, 'http://backend')
    if (raw.startsWith('/uploads/') && /^\/uploads\/(authors|book-covers)\/[\w.-]+$/.test(url.pathname))
      return '/api/backend/media/' + url.pathname.slice(9) + url.search
  } catch {}
  return /^https?:\/\//.test(raw) ? raw : ''
}
