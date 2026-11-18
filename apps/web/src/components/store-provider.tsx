'use client'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
  type ReactNode,
} from 'react'
import type { DemoState } from '@/lib/demo-state'
import type { Book } from '@/lib/books'
import { api, ApiError, listAll, payload, beginSession } from '@/lib/api-client'
import {
  mapBook,
  mapOrder,
  mapProfile,
  type Author,
  type RemoteBook,
  type RemoteUser,
  type RemoteOrder,
} from '@/lib/api-data'
type State = DemoState & { userId: number | null; role: string }
function initial(): State {
  return {
    version: 1,
    signedIn: false,
    userId: null,
    role: 'reader',
    profile: {
      name: '',
      email: '',
      avatar: '',
      createdAt: '2026-01-01',
      favoriteBook: 0,
      favoriteAuthor: '',
      isPublic: false,
      showRead: true,
    },
    cart: [],
    owned: [],
    orders: [],
    progress: {},
    reviews: {},
    notes: [],
    bookmarks: {},
    reader: { theme: 'paper', size: 18, font: 'serif', spacing: 1.75, columns: 2 },
  }
}
type Store = {
  userId: number | null
  state: State
  setState: Dispatch<SetStateAction<State>>
  ready: boolean
  notify: (text: string) => void
  books: Book[]
  categories: string[]
  authors: Author[]
  bookById: (id: number) => Book | undefined
  refreshAccount: () => Promise<void>
  logout: () => Promise<void>
  refreshCatalog: () => Promise<void>
}
const Context = createContext<Store | null>(null)
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial)
  const [books, setBooks] = useState<Book[]>([])
  const [libraryBooks, setLibraryBooks] = useState<Book[]>([])
  const [authors, setAuthors] = useState<Author[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [ready, setReady] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const generation = useRef(0)
  const current = useRef(state)
  current.current = state
  const notify = useCallback((text: string) => setNotice(text), [])
  const refreshCatalog = useCallback(async () => {
    const [catalog, people, groups] = await Promise.all([
      listAll<RemoteBook>('/catalog/books'),
      listAll<Author>('/catalog/authors'),
      listAll<{ id: number; name: string }>('/catalog/categories'),
    ])
    setBooks(catalog.map(mapBook))
    setAuthors(people)
    setCategories(groups.map((c) => c.name))
    setError('')
  }, [])
  const resetPrivate = useCallback(() => {
    setLibraryBooks([])
    setState((previous) => ({ ...initial(), cart: previous.cart, reader: previous.reader }))
  }, [])
  const refreshAccount = useCallback(async () => {
    const epoch = ++generation.current
    let user: RemoteUser
    try {
      user = payload<RemoteUser>(await api('/account/profile'))
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        if (epoch === generation.current) resetPrivate()
        throw e
      }
      if (epoch !== generation.current) return
      throw e
    }
    if (epoch !== generation.current) return
    // Only the same account may retain its cache while it is refreshed.
    if (current.current.userId !== user.id) setLibraryBooks([])
    setState((previous) => ({
      ...(previous.userId === user.id
        ? previous
        : { ...initial(), cart: previous.cart, reader: previous.reader }),
      userId: user.id,
      role: user.role,
      signedIn: true,
      profile: mapProfile(user),
    }))
    const [licenses, orders] = await Promise.all([
      listAll<{ book: RemoteBook }>('/library'),
      ['reader', 'admin', 'support'].includes(user.role)
        ? listAll<RemoteOrder>('/orders')
        : Promise.resolve([]),
    ])
    const owned = licenses.map((l) => l.book.id)
    const progress: State['progress'] = {}
    const reviews: State['reviews'] = {}
    await Promise.all(
      owned.map(async (id) => {
        const [p, r] = await Promise.allSettled([
          api(`/library/${id}/progress`),
          user.role === 'reader' ? api(`/library/${id}/review`) : Promise.resolve({ data: null }),
        ])
        if (p.status === 'fulfilled') {
          const data = payload<{ position: string; percentage: number; updatedAt: string } | null>(
            p.value,
          )
          if (data)
            progress[id] = {
              position: data.position,
              page: Number(data.position.replace('page:', '')) || 0,
              percentage: Number(data.percentage),
              updatedAt: Date.parse(data.updatedAt) || 0,
            }
        }
        if (r.status === 'fulfilled') {
          const data = payload<{ id: number; rating: number; comment: string | null } | null>(
            r.value,
          )
          if (data) reviews[id] = { id: data.id, rating: data.rating, comment: data.comment ?? '' }
        }
      }),
    )
    if (epoch !== generation.current) return
    setLibraryBooks(licenses.map((l) => mapBook(l.book)))
    setState((previous) => ({
      ...previous,
      signedIn: true,
      userId: user.id,
      role: user.role,
      profile: mapProfile(user),
      owned,
      orders: orders.map(mapOrder),
      progress,
      reviews,
      cart: previous.cart.filter((id) => !owned.includes(id)),
      notes: [],
      bookmarks: {},
    }))
  }, [resetPrivate])
  const logout = useCallback(async () => {
    ++generation.current
    beginSession()
    resetPrivate()
    try {
      await api('/account/logout', { method: 'POST' })
    } finally {
      resetPrivate()
    }
  }, [resetPrivate])
  useEffect(() => {
    let active = true
    const expired = () => {
      ++generation.current
      resetPrivate()
    }
    window.addEventListener('orelha:session-expired', expired)
    window.addEventListener('orelha:session-starting', expired)
    try {
      const local = JSON.parse(localStorage.getItem('orelha.web.preferences.v1') ?? 'null')
      if (local) {
        const fresh = initial()
        setState((s) => ({
          ...s,
          cart: Array.isArray(local.cart)
            ? [
                ...new Set<number>(
                  local.cart.filter((id: unknown) => Number.isInteger(id) && Number(id) > 0),
                ),
              ]
            : [],
          reader: {
            ...fresh.reader,
            ...(['paper', 'blue', 'white', 'black'].includes(local.reader?.theme)
              ? { theme: local.reader.theme }
              : {}),
            size: [16, 18, 20, 22, 24, 26].includes(local.reader?.size) ? local.reader.size : 18,
            font: local.reader?.font === 'sans' ? 'sans' : 'serif',
            columns: local.reader?.columns === 1 ? 1 : 2,
            spacing: [1.5, 1.75, 2].includes(local.reader?.spacing) ? local.reader.spacing : 1.75,
          },
        }))
      }
    } catch {}
    Promise.allSettled([refreshCatalog(), refreshAccount()])
      .then((results) => {
        const failed = results.find(
          (r) =>
            r.status === 'rejected' && !(r.reason instanceof ApiError && r.reason.status === 401),
        )
        if (active && failed?.status === 'rejected')
          setError(
            failed.reason instanceof Error
              ? failed.reason.message
              : 'Não foi possível carregar os dados.',
          )
      })
      .finally(() => {
        if (active) setReady(true)
      })
    return () => {
      active = false
      ++generation.current
      window.removeEventListener('orelha:session-expired', expired)
      window.removeEventListener('orelha:session-starting', expired)
    }
  }, [refreshCatalog, refreshAccount, resetPrivate])
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(
          'orelha.web.preferences.v1',
          JSON.stringify({ cart: state.cart, reader: state.reader }),
        )
      } catch {
        notify('Não foi possível guardar o carrinho e a aparência neste navegador.')
      }
  }, [state.cart, state.reader, ready, notify])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 4500)
    return () => clearTimeout(timer)
  }, [notice])
  const bookById = useCallback(
    (id: number) =>
      (state.signedIn ? libraryBooks.find((book) => book.id === id) : undefined) ??
      books.find((book) => book.id === id),
    [books, libraryBooks, state.signedIn],
  )
  const value = useMemo(
    () => ({
      userId: state.userId,
      state,
      setState,
      ready,
      notify,
      books,
      categories,
      authors,
      bookById,
      refreshAccount,
      refreshCatalog,
      logout,
    }),
    [
      state,
      ready,
      notify,
      books,
      categories,
      authors,
      bookById,
      refreshAccount,
      refreshCatalog,
      logout,
    ],
  )
  return (
    <Context.Provider value={value}>
      {error && (
        <div role="alert" className="storage-alert">
          {error}{' '}
          <button
            onClick={() =>
              Promise.all([refreshCatalog(), refreshAccount()])
                .then(() => setError(''))
                .catch((e) => setError(e.message))
            }
          >
            Tentar novamente
          </button>
        </div>
      )}
      {children}
      <div role="status" aria-live="polite" className={notice ? 'toast' : 'sr-only'}>
        {notice}
      </div>
    </Context.Provider>
  )
}
export function useStore() {
  const store = useContext(Context)
  if (!store) throw Error('StoreProvider ausente')
  return store
}
