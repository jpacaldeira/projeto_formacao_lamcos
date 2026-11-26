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
type ErrorBody = {
  message?: unknown
  fields?: { message?: unknown }[]
  errors?: { message?: unknown }[]
}

const networkError = () =>
  new ApiError('Não foi possível conectar. Verifique sua conexão e tente novamente.', 0)

function responseError(raw: ErrorBody | null, status: number, generation: number, expiresSession = true) {
  const field = raw?.fields?.[0]?.message ?? raw?.errors?.[0]?.message
  const message =
    typeof field === 'string'
      ? field
      : typeof raw?.message === 'string'
        ? raw.message
        : 'Não foi possível concluir a solicitação.'
  if (status === 401 && expiresSession) {
    if (generation === sessionGeneration && typeof window !== 'undefined')
      window.dispatchEvent(new Event('orelha:session-expired'))
    return new ApiError('Sua sessão terminou. Entre novamente.', status)
  }
  return new ApiError(message, status)
}

export type UploadProgress =
  | { phase: 'sending'; percent: number | null }
  | { phase: 'processing' }

export function uploadForm<T = unknown>(
  path: string,
  body: FormData,
  { signal, onProgress }: { signal: AbortSignal; onProgress: (progress: UploadProgress) => void },
): Promise<T> {
  const generation = sessionGeneration
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason)
      return
    }

    const request = new XMLHttpRequest()
    const abort = () => request.abort()
    request.upload.addEventListener('progress', (event) => {
      onProgress({
        phase: 'sending',
        percent: event.lengthComputable && event.total
          ? Math.floor((event.loaded / event.total) * 100)
          : null,
      })
    })
    request.upload.addEventListener('load', () => onProgress({ phase: 'processing' }))
    request.addEventListener('load', () => {
      if (request.status >= 200 && request.status < 300) resolve(request.response as T)
      else reject(responseError(request.response, request.status, generation))
    })
    request.addEventListener('error', () => reject(networkError()))
    request.addEventListener('abort', () => reject(signal.reason))
    request.addEventListener('loadend', () => signal.removeEventListener('abort', abort), { once: true })
    request.open('POST', '/api/backend' + path)
    request.responseType = 'json'
    request.setRequestHeader('X-Orelha-Request', '1')
    signal.addEventListener('abort', abort, { once: true })
    request.send(body)
  })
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
    throw networkError()
  }
  const raw = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) throw responseError(raw, response.status, generation, !path.startsWith('/auth/'))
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
