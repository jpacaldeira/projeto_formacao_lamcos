import { ApiError, requestApi, type ApiPage } from './api'
import type { Book } from './catalog'

export type Account = {
  id: number
  fullName: string | null
  email: string
  role: 'reader' | 'editor' | 'support' | 'admin'
  isPublic: boolean
  showReadCount: boolean
  createdAt: string
  updatedAt: string
  avatarUrl: string | null
  favoriteBookId: number | null
  favoriteAuthorId: number | null
  favoriteAuthorName: string | null
}
export type Session = { token: string; user: Account }
export type Signup = { fullName: string; email: string; password: string; passwordConfirmation: string }
export type ProfileChanges = Partial<Pick<Account, 'fullName' | 'isPublic' | 'showReadCount' | 'favoriteBookId' | 'favoriteAuthorId'>> | {
  email: string
  currentPassword: string
}
export type PasswordChange = { currentPassword: string; password: string; passwordConfirmation: string }

export type LibraryEntry = {
  id: number
  book: Book & { accessSuspended: boolean; hasEbook: boolean }
  progress: { position: string; percentage: number } | null
  review?: { id: number; rating: number; comment: string | null } | null
}

export async function login(email: string, password: string, signal: AbortSignal) {
  try {
    const result = await requestApi<{ data: Session }>('/auth/login', {
      method: 'POST',
      body: { email, password },
      signal,
    })
    const { token, user } = result.data
    if (user.favoriteAuthorId && !user.favoriteAuthorName) {
      return { token, user: await getProfile(token, signal).catch(() => user) }
    }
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

export function getLibrary(token: string, page: number, signal: AbortSignal, withReviews = false) {
  return requestApi<ApiPage<LibraryEntry>>(
    '/library?page=' + page + '&perPage=' + (withReviews ? '100&includeReviews=true' : '24'), { token, signal },
  )
}

export async function getOwnedBooks(token: string, ids: number[], signal: AbortSignal) {
  const owned = new Map<number, LibraryEntry>()
  const wanted = new Set(ids)
  if (!wanted.size) return owned
  if (wanted.size <= 6) {
    await Promise.all(ids.map(async (id) => {
      try {
        const { data } = await requestApi<{ data: LibraryEntry }>('/library/' + id, { token, signal })
        owned.set(id, data)
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 404)) throw error
      }
    }))
    return owned
  }
  for (let page = 1; owned.size < wanted.size; page++) {
    const result = await requestApi<ApiPage<LibraryEntry>>('/library?page=' + page + '&perPage=100', { token, signal })
    for (const entry of result.data) {
      if (wanted.has(entry.book.id)) owned.set(entry.book.id, entry)
    }
    if (page >= result.metadata.lastPage) break
  }
  return owned
}

export async function saveAvatar(id: number, token: string, form: FormData | null) {
  const path = '/users/' + id + '/avatar'
  if (!form) {
    await requestApi<void>(path, { token, method: 'DELETE' })
    return { avatarUrl: null }
  }
  const { data } = await requestApi<{ data: Account }>(path, { token, method: 'POST', body: form })
  return { avatarUrl: data.avatarUrl, updatedAt: data.updatedAt }
}
