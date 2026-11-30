import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import {
  getProfile, login, logout, saveAvatar, signup, updatePassword, updateProfile,
  type PasswordChange, type ProfileChanges, type Session, type Signup,
} from './account'
import { ApiError, configuredApiBase } from './api'

const storageKey = 'orelha.session'
const storageOrigin = configuredApiBase || 'metro-local'
const nativeStorage = Platform.OS !== 'web'

type SessionContextValue = {
  session: Session | null
  restoring: boolean
  restoreError: string | null
  retryRestore: () => void
  signIn: (email: string, password: string, signal: AbortSignal) => Promise<void>
  createAccount: (input: Signup, signal: AbortSignal) => Promise<void>
  changeAvatar: (form: FormData | null) => Promise<void>
  saveProfile: (input: ProfileChanges) => Promise<void>
  changePassword: (input: PasswordChange) => Promise<void>
  signOut: () => Promise<void>
  expireSession: (token: string) => Promise<void>
}

const SessionContext = createContext<SessionContextValue | null>(null)

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null)
  const [restoring, setRestoring] = useState(nativeStorage)
  const [restoreError, setRestoreError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const activeToken = useRef<string | null>(null)
  const authenticating = useRef(false)
  const clearing = useRef<Promise<void> | null>(null)

  useEffect(() => {
    if (!nativeStorage) return
    const controller = new AbortController()

    async function restore() {
      try {
        const value = await SecureStore.getItemAsync(storageKey)
        if (!value || controller.signal.aborted) return
        const stored = JSON.parse(value) as { origin?: unknown; token?: unknown } | null
        if (!stored || stored.origin !== storageOrigin || typeof stored.token !== 'string') return
        const token = stored.token
        const user = await getProfile(token, controller.signal)
        if (!controller.signal.aborted) {
          activeToken.current = token
          setSession({ token, user })
        }
      } catch (error) {
        if (controller.signal.aborted) return
        if (error instanceof ApiError && error.status === 401) {
          await SecureStore.deleteItemAsync(storageKey)
        } else {
          setRestoreError('Não foi possível recuperar sua sessão. Confira a conexão e tente novamente.')
        }
      }
    }

    void restore()
      .catch(() => {
        if (!controller.signal.aborted) setRestoreError('Não foi possível acessar a sessão salva no aparelho.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setRestoring(false)
      })

    return () => controller.abort()
  }, [attempt])

  function retryRestore() {
    setRestoreError(null)
    setRestoring(true)
    setAttempt((value) => value + 1)
  }

  async function authenticate(request: () => Promise<Session>, signal: AbortSignal) {
    if (authenticating.current) throw new Error('Já há uma tentativa em andamento. Tente novamente em instantes.')
    authenticating.current = true
    try {
      await clearing.current?.catch(() => undefined)
      if (signal.aborted) return
      const authenticated = await request()
      if (signal.aborted) {
        void logout(authenticated.token).catch(() => undefined)
        return
      }
      try {
        if (nativeStorage) {
          await SecureStore.setItemAsync(storageKey, JSON.stringify({
            origin: storageOrigin,
            token: authenticated.token,
          }))
        }
      } catch {
        void logout(authenticated.token).catch(() => undefined)
        throw new Error('Não foi possível salvar sua sessão neste aparelho.')
      }
      if (signal.aborted) {
        void logout(authenticated.token).catch(() => undefined)
        if (nativeStorage) await SecureStore.deleteItemAsync(storageKey)
        return
      }
      activeToken.current = authenticated.token
      setSession(authenticated)
    } finally {
      authenticating.current = false
    }
  }

  function signIn(email: string, password: string, signal: AbortSignal) {
    return authenticate(() => login(email, password, signal), signal)
  }

  function createAccount(input: Signup, signal: AbortSignal) {
    return authenticate(() => signup(input, signal), signal)
  }

  const expireSession = useCallback(async (token: string) => {
    if (activeToken.current !== token) return
    if (!clearing.current) {
      clearing.current = (async () => {
        try {
          if (nativeStorage) await SecureStore.deleteItemAsync(storageKey)
        } finally {
          activeToken.current = null
          setSession(null)
        }
      })().finally(() => {
        clearing.current = null
      })
    }
    return clearing.current
  }, [])

  async function saveProfile(input: ProfileChanges) {
    if (!session) return
    const next = await updateProfile(session.token, input)
    if (next.email !== session.user.email) {
      await expireSession(session.token)
      return
    }
    setSession((current) => current?.token === session.token ? { ...current, user: next } : current)
  }

  async function changeAvatar(form: FormData | null) {
    if (!session) return
    const avatar = await saveAvatar(session.user.id, session.token, form)
    setSession((current) => current?.token === session.token ? { ...current, user: { ...current.user, ...avatar } } : current)
  }

  async function changePassword(input: PasswordChange) {
    if (!session) return
    await updatePassword(session.token, input)
    await expireSession(session.token)
  }

  async function signOut() {
    if (!session) return
    try {
      await logout(session.token)
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error
    }
    await expireSession(session.token)
  }

  return (
    <SessionContext.Provider value={{ session, restoring, restoreError, retryRestore, signIn, createAccount, saveProfile, changeAvatar, changePassword, signOut, expireSession }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('SessionProvider ausente.')
  return context
}
