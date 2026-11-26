import { books, bookById } from './books'
import { installments } from './utils'
export type ReaderTheme = 'paper' | 'blue' | 'white' | 'black'
export type ReaderPreferences = {
  theme: ReaderTheme
  size: number
  font: 'serif' | 'sans'
  spacing: number
  progressDisplay: 'percentage' | 'pages'
}
export const readerSelection = {
  paper: { background: '#d9b975', foreground: '#24334b' },
  blue: { background: '#a697bf', foreground: '#1b1b28' },
  white: { background: '#d6d6d6', foreground: '#202020' },
  black: { background: '#a9a9a9', foreground: '#111111' },
} satisfies Record<ReaderTheme, { background: string; foreground: string }>

export const readerTextSize = { min: 12, max: 26, default: 18 }

export function restoreReaderTextSize(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(readerTextSize.min, Math.min(readerTextSize.max, Math.round(value)))
    : readerTextSize.default
}

export type Profile = {
  name: string
  email: string
  createdAt: string
  avatar: string
  favoriteBook: number // 0 means no favorite selected in the local demo.
  favoriteAuthor: string
  favoriteAuthorId?: number | null
  isPublic: boolean
  showRead: boolean
}
export type Progress = { position?: string; page: number; percentage: number; updatedAt: number }
export type Order = {
  status?: string
  number?: string
  itemPrices?: Record<number, number>
  id: string
  createdAt: string
  items: number[]
  total: number
  method: 'pix' | 'card'
  payments: number[]
}
export type Note = { id: string; bookId: number; page: number; text: string }
export type DemoState = {
  version: 1
  signedIn: boolean
  profile: Profile
  cart: number[]
  owned: number[]
  orders: Order[]
  progress: Record<string, Progress>
  reviews: Record<string, { id?: number; rating: number; comment: string }>
  notes: Note[]
  bookmarks: Record<string, number[]>
  reader: ReaderPreferences
}
export const STORAGE_KEY = 'orelha.demo.v1'
export function initialState(): DemoState {
  return {
    version: 1,
    signedIn: false,
    profile: {
      name: 'João Pedro',
      email: 'leitor@example.com',
      createdAt: '2026-11-16',
      avatar: '',
      favoriteBook: 1,
      favoriteAuthor: 'Marina Costa',
      isPublic: false,
      showRead: true,
    },
    cart: [],
    owned: [1, 3, 7],
    orders: [],
    progress: {
      '1': { page: 4, percentage: 42, updatedAt: 3 },
      '3': { page: 11, percentage: 100, updatedAt: 1 },
      '7': { page: 7, percentage: 68, updatedAt: 2 },
    },
    reviews: {},
    notes: [],
    bookmarks: {},
    reader: { theme: 'paper', size: readerTextSize.default, font: 'serif', spacing: 1.75, progressDisplay: 'percentage' },
  }
}
const isRecord = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === 'object' && !Array.isArray(x)
const validId = (x: unknown): x is number => typeof x === 'number' && !!bookById(x)
export function restoreState(raw: string | null): DemoState {
  const fresh = initialState()
  if (!raw) return fresh
  try {
    const data: unknown = JSON.parse(raw)
    if (!isRecord(data) || data.version !== 1) return fresh
    const ids = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter(validId))] : [])
    const owned = ids(data.owned)
    const profile = isRecord(data.profile) ? data.profile : {}
    const reader = isRecord(data.reader) ? data.reader : {}
    const text = (v: unknown, fallback: string, max = 100) =>
      typeof v === 'string' && v.length <= max ? v : fallback
    fresh.signedIn = data.signedIn === true
    fresh.owned = owned
    fresh.cart = ids(data.cart).filter((id) => !owned.includes(id))
    fresh.profile = {
      name: text(profile.name, fresh.profile.name),
      email: text(profile.email, fresh.profile.email, 254),
      createdAt: fresh.profile.createdAt,
      avatar:
        typeof profile.avatar === 'string' &&
        /^data:image\/(png|jpeg|webp);base64,/.test(profile.avatar) &&
        profile.avatar.length < 1500000
          ? profile.avatar
          : '',
      favoriteBook:
        profile.favoriteBook === 0 ? 0 : validId(profile.favoriteBook) ? profile.favoriteBook : 1,
      favoriteAuthor: text(profile.favoriteAuthor, fresh.profile.favoriteAuthor),
      isPublic: profile.isPublic === true,
      showRead: profile.showRead !== false,
    }
    fresh.reader = {
      theme: ['paper', 'blue', 'white', 'black'].includes(String(reader.theme))
        ? (reader.theme as ReaderTheme)
        : 'paper',
      size: restoreReaderTextSize(reader.size),
      font: reader.font === 'sans' ? 'sans' : 'serif',
      spacing: [1.5, 1.75, 2].includes(Number(reader.spacing)) ? Number(reader.spacing) : 1.75,
      progressDisplay: reader.progressDisplay === 'pages' ? 'pages' : 'percentage',
    }
    fresh.progress = {}
    if (isRecord(data.progress))
      for (const [key, p] of Object.entries(data.progress))
        if (
          owned.includes(Number(key)) &&
          isRecord(p) &&
          Number.isInteger(p.page) &&
          Number(p.page) >= 0 &&
          Number(p.page) < 12 &&
          typeof p.percentage === 'number' &&
          Number.isFinite(p.percentage)
        )
          fresh.progress[key] = {
            page: Number(p.page),
            percentage: Math.max(0, Math.min(100, p.percentage)),
            updatedAt:
              typeof p.updatedAt === 'number' && Number.isFinite(p.updatedAt) ? p.updatedAt : 0,
          }
    if (Array.isArray(data.orders))
      fresh.orders = data.orders
        .filter(
          (o): o is Order =>
            isRecord(o) &&
            typeof o.id === 'string' &&
            typeof o.createdAt === 'string' &&
            Number.isFinite(Date.parse(o.createdAt)) &&
            Array.isArray(o.items) &&
            o.items.length > 0 &&
            o.items.every(validId) &&
            ['pix', 'card'].includes(String(o.method)) &&
            Number.isSafeInteger(o.total) &&
            Number(o.total) >= 0 &&
            Array.isArray(o.payments) &&
            o.payments.length >= 1 &&
            o.payments.length <= 3 &&
            o.payments.every((p) => Number.isSafeInteger(p) && p >= 0) &&
            o.payments.reduce((a: number, b: number) => a + b, 0) === o.total,
        )
        .slice(0, 100)
    if (isRecord(data.reviews))
      for (const [id, r] of Object.entries(data.reviews))
        if (
          owned.includes(Number(id)) &&
          isRecord(r) &&
          Number.isInteger(r.rating) &&
          Number(r.rating) >= 1 &&
          Number(r.rating) <= 5 &&
          typeof r.comment === 'string'
        )
          fresh.reviews[id] = { rating: Number(r.rating), comment: r.comment.slice(0, 1000) }
    if (Array.isArray(data.notes))
      fresh.notes = data.notes
        .filter(
          (n): n is Note =>
            isRecord(n) &&
            typeof n.id === 'string' &&
            validId(n.bookId) &&
            owned.includes(n.bookId) &&
            Number.isInteger(n.page) &&
            Number(n.page) >= 0 &&
            Number(n.page) < 12 &&
            typeof n.text === 'string' &&
            n.text.length <= 2000,
        )
        .slice(0, 200)
    if (isRecord(data.bookmarks))
      for (const [id, values] of Object.entries(data.bookmarks))
        if (owned.includes(Number(id)) && Array.isArray(values))
          fresh.bookmarks[id] = [
            ...new Set(values.filter((v): v is number => Number.isInteger(v) && v >= 0 && v < 12)),
          ]
    return fresh
  } catch {
    return fresh
  }
}
export function addToCart(state: DemoState, id: number): DemoState {
  return !bookById(id) || state.owned.includes(id) || state.cart.includes(id)
    ? state
    : { ...state, cart: [...state.cart, id] }
}
export function purchase(state: DemoState, method: 'pix' | 'card', parts: number): DemoState {
  if (!state.signedIn) return state
  const items = [...new Set(state.cart)].filter((id) => bookById(id) && !state.owned.includes(id))
  if (!items.length) return state
  const total = items.reduce((sum, id) => sum + books.find((b) => b.id === id)!.price, 0)
  const order: Order = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    items,
    total,
    method,
    payments: installments(total, method === 'pix' ? 1 : parts),
  }
  return { ...state, cart: [], owned: [...state.owned, ...items], orders: [order, ...state.orders] }
}
