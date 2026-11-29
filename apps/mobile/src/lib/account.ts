import { ApiError, requestApi, type ApiPage } from './api'
import type { Book } from './catalog'

export type Account = {
  id: number
  fullName: string | null
  email: string
  role: 'reader' | 'editor' | 'support' | 'admin'
  isPublic: boolean
  showReadCount: boolean
}
export type Session = { token: string; user: Account }
export type Signup = { fullName: string; email: string; password: string; passwordConfirmation: string }
export type ProfileChanges = Partial<Pick<Account, 'fullName' | 'isPublic' | 'showReadCount'>> | {
  email: string
  currentPassword: string
}
export type PasswordChange = { currentPassword: string; password: string; passwordConfirmation: string }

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

export async function signup(input: Signup, signal: AbortSignal) {
  const result = await requestApi<{ data: Session }>('/auth/signup', {
    method: 'POST', body: input, signal,
  })
  const { token } = result.data
  try {
    return { token, user: await getProfile(token, signal) }
  } catch (error) {
    void logout(token).catch(() => undefined)
    if (signal.aborted) throw error
    throw new Error('Conta criada. Use “Já tenho conta” para entrar.')
  }
}

export async function updateProfile(token: string, input: ProfileChanges) {
  const result = await requestApi<{ data: Account }>('/account/profile', {
    method: 'PATCH', body: input, token,
  })
  return result.data
}

export async function updatePassword(token: string, input: PasswordChange) {
  await requestApi<void>('/account/password', { method: 'POST', body: input, token })
}

export function accountError(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.fields.some(({ field, rule }) => field === 'email' && rule === 'database.unique')) {
      return 'Este e-mail já está em uso.'
    }
    if (error.fields.some(({ field }) => field === 'email')) return 'Informe um e-mail válido.'
  }
  return error instanceof Error ? error.message : fallback
}

export function logout(token: string) {
  return requestApi<{ message: string }>('/account/logout', { method: 'POST', token })
}

export function getLibrary(token: string, page: number, signal: AbortSignal) {
  return requestApi<ApiPage<LibraryEntry>>('/library?page=' + page + '&perPage=24', { token, signal })
}
