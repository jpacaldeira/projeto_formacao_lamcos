import { ApiError, requestApi, type ApiPage } from './api'
import type { Book } from './catalog'

export type Account = { id: number; fullName: string | null; email: string }
export type Session = { token: string; user: Account }

export type LibraryEntry = {
  id: number
  book: Book & { accessSuspended: boolean; hasEbook: boolean }
  progress: { position: string; percentage: number } | null
}

export async function login(email: string, password: string, signal: AbortSignal) {
  try {
    const result = await requestApi<{ data: Session }>('/auth/login', {
      method: 'POST',
      body: { email, password },
      signal,
    })
    return result.data
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      throw new Error('E-mail ou senha inválidos.')
    }
    if (error instanceof ApiError && error.status === 429) {
      throw new Error('Muitas tentativas. Aguarde um momento e tente novamente.')
    }
    throw error
  }
}

export async function getProfile(token: string, signal: AbortSignal) {
  const result = await requestApi<{ data: Account }>('/account/profile', { token, signal })
  return result.data
}

export function logout(token: string) {
  return requestApi<{ message: string }>('/account/logout', { method: 'POST', token })
}

export function getLibrary(token: string, page: number, signal: AbortSignal) {
  return requestApi<ApiPage<LibraryEntry>>('/library?page=' + page + '&perPage=24', { token, signal })
}
