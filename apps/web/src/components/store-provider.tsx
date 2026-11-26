'use client'
import { usePathname } from 'next/navigation'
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
import { readerTextSize, restoreReaderTextSize, type DemoState } from '@/lib/demo-state'
import type { Book, BookCategory } from '@/lib/books'
import { api, ApiError, listAll, payload, beginSession } from '@/lib/api-client'
import {
  mapBook,
  mapOrder,
  mapProfile,
  type Author,
  type RemoteBook,
  type RemoteLicense,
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
    reader: { theme: 'paper', size: readerTextSize.default, font: 'serif', spacing: 1.75, progressDisplay: 'percentage' },
  }
}
type Store = {
  userId: number | null
  state: State
  setState: Dispatch<SetStateAction<State>>
  ready: boolean
  catalogReady: boolean
  libraryReady: boolean
  ordersReady: boolean
  notify: (text: string) => void
  books: Book[]
  categories: BookCategory[]
  authors: Author[]
  bookById: (id: number) => Book | undefined
  refreshAccount: (waitForDetails?: boolean) => Promise<void>
  logout: () => Promise<void>
  refreshCatalog: () => Promise<void>
  cacheCatalogBooks: (books: Book[]) => void
}
const Context = createContext<Store | null>(null)
export function StoreProvider({ children }: { children: ReactNode }) {
  const path = usePathname()
  const localReader = path === '/ler/local'
  const previousPath = useRef(path)
  const [state, setState] = useState(initial)
  const [books, setBooks] = useState<Book[]>([])
  const [libraryBooks, setLibraryBooks] = useState<Book[]>([])
  const [authors, setAuthors] = useState<Author[]>([])
  const [categories, setCategories] = useState<BookCategory[]>([])
  const [ready, setReady] = useState(false)
  const [catalogReady, setCatalogReady] = useState(false)
  const [libraryReady, setLibraryReady] = useState(false)
  const [ordersReady, setOrdersReady] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const generation = useRef(0)
  const libraryRequest = useRef<{ epoch: number; promise: Promise<void> } | null>(null)
  const current = useRef(state)
  current.current = state
  const notify = useCallback((text: string) => setNotice(text), [])
  const catalogRequest = useRef<Promise<void> | null>(null)
  const refreshDirectories = useCallback((signal?: AbortSignal) => Promise.all([
    listAll<Author>('/catalog/authors', signal).then(setAuthors),
    listAll<BookCategory>('/catalog/categories', signal).then(setCategories),
  ]), [])
  const refreshCatalog = useCallback(() => {
    if (!catalogRequest.current) {
      catalogRequest.current = listAll<RemoteBook>('/catalog/books')
        .then((catalog) => { setBooks(catalog.map(mapBook)) })
        .catch((error: unknown) => {
          setError(error instanceof Error ? error.message : 'Não foi possível carregar o catálogo.')
          throw error
        })
        .finally(() => {
          catalogRequest.current = null
          setCatalogReady(true)
        })
    }
    return catalogRequest.current
  }, [])
  const cacheCatalogBooks = useCallback((fresh: Book[]) => {
    if (!fresh.length) return
    const byId = new Map(fresh.map((book) => [book.id, book]))
    setBooks((current) => [...new Map([...current, ...fresh].map((book) => [book.id, book])).values()])
    setLibraryBooks((current) => current.map((book) => {
      const details = byId.get(book.id)
      return details ? { ...details, accessSuspended: book.accessSuspended } : book
    }))
  }, [])
  const resetPrivate = useCallback(() => {
    setLibraryBooks([])
    setLibraryReady(true)
    setOrdersReady(true)
    setState((previous) => ({ ...initial(), cart: previous.cart, reader: previous.reader }))
  }, [])
  const refreshLibrary = useCallback((userId = current.current.userId) => {
    if (!userId) return Promise.resolve()
    const epoch = generation.current
    if (libraryRequest.current?.epoch === epoch) return libraryRequest.current.promise
    const isCurrent = () => generation.current === epoch
    const promise = listAll<RemoteLicense>('/library')
      .then((licenses) => {
        if (!isCurrent()) return
        const owned = licenses.map(({ book }) => book.id)
        const progress: State['progress'] = {}
        for (const { book, progress: reading } of licenses) {
          if (!reading) continue
          progress[book.id] = {
            position: reading.position,
            page: Number(reading.position.replace('page:', '')) || 0,
            percentage: Number(reading.percentage),
            updatedAt: Date.parse(reading.updatedAt) || 0,
          }
        }
        setLibraryBooks(licenses.map(({ book }) => mapBook(book)))
        setState((previous) => {
          if (previous.userId !== userId) return previous
          for (const id of owned) {
            const cached = previous.progress[id]
            if (cached && cached.updatedAt >= (progress[id]?.updatedAt ?? 0))
              progress[id] = cached
          }
          return {
            ...previous,
            owned,
            progress,
            cart: previous.cart.filter((id) => !owned.includes(id)),
          }
        })
      })
      .finally(() => {
        if (libraryRequest.current?.epoch === epoch) libraryRequest.current = null
        if (isCurrent()) setLibraryReady(true)
      })
    libraryRequest.current = { epoch, promise }
    return promise
  }, [])

  useEffect(() => {
    const navigated = previousPath.current !== path
    previousPath.current = path
    if (navigated && state.signedIn && (path === '/biblioteca' || path.startsWith('/biblioteca/')))
      void refreshLibrary().catch(() => {})
  }, [path, refreshLibrary, state.signedIn])

  const refreshAccount = useCallback(
    async (waitForDetails = true) => {
      const epoch = ++generation.current
      const isCurrent = () => epoch === generation.current
      let user: RemoteUser
      try {
        user = payload<RemoteUser>(await api('/account/profile'))
      } catch (error) {
        if (isCurrent()) {
          if (error instanceof ApiError && error.status === 401) resetPrivate()
          setReady(true)
          throw error
        }
        // The client clears the session before a 401 reaches this caller.
        if (error instanceof ApiError && error.status === 401) throw error
        return
      }
      if (!isCurrent()) return
      if (current.current.userId !== user.id) {
        setLibraryBooks([])
        setLibraryReady(false)
        setOrdersReady(false)
      }
      setState((previous) => ({
        ...(previous.userId === user.id
          ? previous
          : { ...initial(), cart: previous.cart, reader: previous.reader }),
        userId: user.id,
        role: user.role,
        signedIn: true,
        profile: mapProfile(user),
      }))
      setReady(true)

      const library = refreshLibrary(user.id)
      const orderList = ['reader', 'admin', 'support'].includes(user.role)
        ? listAll<RemoteOrder>('/orders')
        : Promise.resolve([])
      const orders = orderList
        .then((data) => {
          if (isCurrent())
            setState((previous) =>
              previous.userId === user.id ? { ...previous, orders: data.map(mapOrder) } : previous,
            )
        })
        .finally(() => {
          if (isCurrent()) setOrdersReady(true)
        })
      const details = Promise.all([library, orders])
      if (waitForDetails) await details
      else
        void details.catch((error) => {
          if (isCurrent())
            setError(error instanceof Error ? error.message : 'Não foi possível carregar a conta.')
        })
    },
    [refreshLibrary, resetPrivate],
  )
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
      setReady(true)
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
            size: restoreReaderTextSize(local.reader?.size),
            font: local.reader?.font === 'sans' ? 'sans' : 'serif',
            spacing: [1.5, 1.75, 2].includes(local.reader?.spacing) ? local.reader.spacing : 1.75,
            progressDisplay: local.reader?.progressDisplay === 'pages' ? 'pages' : 'percentage',
          },
        }))
      }
    } catch {}
    const report = (error: unknown) => {
      if (active && !(error instanceof ApiError && error.status === 401))
        setError(error instanceof Error ? error.message : 'Não foi possível carregar os dados.')
    }
    const directories = new AbortController()
    void refreshDirectories(directories.signal).catch(report)
    void refreshAccount().catch(report)
    return () => {
      active = false
      directories.abort()
      ++generation.current
      window.removeEventListener('orelha:session-expired', expired)
      window.removeEventListener('orelha:session-starting', expired)
    }
  }, [refreshDirectories, refreshAccount, resetPrivate])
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
      catalogReady,
      libraryReady,
      ordersReady,
      notify,
      books,
      categories,
      authors,
      bookById,
      refreshAccount,
      refreshCatalog,
      cacheCatalogBooks,
      logout,
    }),
    [
      state,
      ready,
      catalogReady,
      libraryReady,
      ordersReady,
      notify,
      books,
      categories,
      authors,
      bookById,
      refreshAccount,
      refreshCatalog,
      cacheCatalogBooks,
      logout,
    ],
  )
  return (
    <Context.Provider value={value}>
      {error && !localReader && (
        <div role="alert" className="storage-alert">
          {error}{' '}
          <button
            onClick={() =>
              Promise.allSettled([refreshCatalog(), refreshDirectories(), refreshAccount()]).then((results) => {
                const failure = results.find(
                  (result) =>
                    result.status === 'rejected' &&
                    !(result.reason instanceof ApiError && result.reason.status === 401),
                )
                setError(
                  failure?.status === 'rejected'
                    ? failure.reason instanceof Error
                      ? failure.reason.message
                      : 'Não foi possível carregar os dados.'
                    : '',
                )
              })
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
