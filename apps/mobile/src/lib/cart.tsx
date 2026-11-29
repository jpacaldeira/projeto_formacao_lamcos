import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { configuredApiBase } from './api'

export const cartLimit = 100
const key = 'orelha.cart.' + (configuredApiBase || 'metro-local')

type Cart = { bookIds: number[]; orders: Record<string, number> }
type CartContextValue = Cart & {
  ready: boolean
  readError: boolean
  retryRead: () => void
  storageError: boolean
  add: (id: number) => void
  remove: (id: number) => void
  rememberOrder: (userId: number, orderId: number) => void
  finishOrder: (userId: number, orderId: number, purchased: number[]) => void
}

const CartContext = createContext<CartContextValue | null>(null)
const empty: Cart = { bookIds: [], orders: {} }

function isId(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 2_147_483_647
}

function restore(raw: string | null): Cart {
  if (!raw) return empty
  const value = JSON.parse(raw) as Partial<Cart> | null
  return {
    bookIds: [...new Set(Array.isArray(value?.bookIds) ? value.bookIds.filter(isId) : [])].slice(0, cartLimit),
    orders: Object.fromEntries(Object.entries(value?.orders ?? {}).filter(([user, id]) => /^\d+$/.test(user) && isId(id))),
  }
}

export function CartProvider({ children }: PropsWithChildren) {
  const [cart, setCart] = useState(empty)
  const [ready, setReady] = useState(false)
  const [readError, setReadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [storageError, setStorageError] = useState(false)
  const current = useRef(cart)
  const writes = useRef<Promise<void>>(Promise.resolve())
  const hydrated = useRef(false)

  useEffect(() => {
    let active = true
    void AsyncStorage.getItem(key).then((value) => {
      if (!active) return
      current.current = restore(value)
      setCart(current.current)
      hydrated.current = true
      setReady(true)
    }).catch(() => {
      if (active) setReadError(true)
    })
    return () => { active = false }
  }, [attempt])

  function retryRead() {
    setReadError(false)
    setAttempt((value) => value + 1)
  }

  const update = useCallback((change: (value: Cart) => Cart) => {
    if (!hydrated.current) return
    const next = change(current.current)
    if (next === current.current) return
    current.current = next
    setCart(next)
    writes.current = writes.current.then(async () => {
      try {
        await AsyncStorage.setItem(key, JSON.stringify(next))
        setStorageError(false)
      } catch {
        setStorageError(true)
      }
    })
  }, [])

  function add(id: number) {
    update((value) => {
      if (!isId(id) || value.bookIds.includes(id) || value.bookIds.length >= cartLimit) return value
      return { ...value, bookIds: [...value.bookIds, id] }
    })
  }

  function remove(id: number) {
    update((value) => ({ ...value, bookIds: value.bookIds.filter((bookId) => bookId !== id) }))
  }

  function rememberOrder(userId: number, orderId: number) {
    update((value) => value.orders[userId] === orderId
      ? value
      : { ...value, orders: { ...value.orders, [userId]: orderId } })
  }

  const finishOrder = useCallback((userId: number, orderId: number, purchased: number[]) => {
    update((value) => {
      if (value.orders[userId] !== orderId) return value
      const orders = { ...value.orders }
      delete orders[userId]
      const bookIds = value.bookIds.filter((id) => !purchased.includes(id))
      return { bookIds, orders }
    })
  }, [update])

  return (
    <CartContext.Provider value={{ ...cart, ready, readError, retryRead, storageError, add, remove, rememberOrder, finishOrder }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const value = useContext(CartContext)
  if (!value) throw new Error('CartProvider ausente.')
  return value
}
