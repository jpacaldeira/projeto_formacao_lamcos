import Constants from 'expo-constants'
import { Platform } from 'react-native'

export const configuredApiBase = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '')

export function apiBase() {
  if (configuredApiBase) {
    if (!__DEV__ && !configuredApiBase.toLowerCase().startsWith('https://')) {
      throw new Error('Configure um endereço HTTPS para a API da Orelha.')
    }
    return configuredApiBase
  }
  if (__DEV__) {
    if (Platform.OS === 'web') return '/orelha-dev'
    const host = Constants.expoConfig?.hostUri
    if (host) return 'http://' + host + '/orelha-dev'
  }
  throw new Error('Configure o endereço da API da Orelha.')
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly fields: { field: string; rule: string }[] = [],
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  token?: string
  body?: object | FormData
  signal?: AbortSignal
}

export type ApiPage<T> = {
  data: T[]
  metadata: { currentPage: number; lastPage: number; total: number }
}

export async function requestApi<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, method = 'GET', signal, token } = options
  const url = apiBase() + '/api/v1' + path
  const multipart = body instanceof FormData
  const response = await fetch(url, {
    method,
    signal,
    headers: {
      Accept: 'application/json',
      ...(token && { Authorization: 'Bearer ' + token }),
      ...(body && !multipart && { 'Content-Type': 'application/json' }),
    },
    body: multipart ? body : body ? JSON.stringify(body) : undefined,
  }).catch((error: unknown) => {
    if (signal?.aborted) throw error
    throw new ApiError(0, 'Confira a conexão com a API da Orelha e tente novamente.')
  })

  if (!response.ok) {
    const error: { message?: unknown; fields?: unknown } | null = await response.json().catch(() => null)
    const message = response.status < 500 && typeof error?.message === 'string'
      ? error.message
      : 'A API da Orelha está indisponível. Tente novamente em instantes.'
    const fields = Array.isArray(error?.fields) ? error.fields.filter((field) =>
      field && typeof field.field === 'string' && typeof field.rule === 'string',
    ) : []
    throw new ApiError(response.status, message, fields)
  }

  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}
