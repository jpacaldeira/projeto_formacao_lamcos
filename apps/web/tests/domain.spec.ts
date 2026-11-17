import { test, expect } from '@playwright/test'
import { addToCart, initialState, purchase, restoreState } from '../src/lib/demo-state'
import { installments, safeReturnTo } from '../src/lib/utils'
import { searchBooks } from '../src/lib/search'
test('carrinho não duplica ebooks, não aceita adquiridos e não compra desconectado', () => {
  const s = initialState()
  expect(addToCart(s, 1)).toBe(s)
  expect(addToCart(s, 999)).toBe(s)
  const withBook = addToCart(s, 2)
  expect(addToCart(withBook, 2).cart).toEqual([2])
  expect(purchase(withBook, 'card', 3)).toBe(withBook)
})
test('compra atômica mantém centavos, cria biblioteca e é idempotente com carrinho vazio', () => {
  const s = addToCart({ ...initialState(), signedIn: true }, 2)
  const bought = purchase(s, 'card', 3)
  expect(bought.cart).toEqual([])
  expect(bought.owned).toContain(2)
  expect(bought.orders[0].total).toBe(4290)
  expect(bought.orders[0].payments.reduce((a, b) => a + b, 0)).toBe(4290)
  expect(purchase(bought, 'card', 3)).toBe(bought)
  expect(installments(10000, 3)).toEqual([3334, 3333, 3333])
})
test('persistência descarta dados corrompidos sem quebrar a aplicação', () => {
  expect(restoreState('{broken')).toEqual(initialState())
  const restored = restoreState(
    JSON.stringify({
      version: 1,
      signedIn: true,
      owned: [1, 1, 999, '2'],
      cart: [1, 2, 2, 999],
      profile: { name: 42, avatar: 'javascript:alert(1)' },
      reader: { size: 999, theme: 'unknown' },
      progress: { '1': { page: 300, percentage: 400 } },
      notes: [{ text: 'incompleto' }],
      orders: [{ id: 'incompleto' }],
    }),
  )
  expect(restored.owned).toEqual([1])
  expect(restored.cart).toEqual([2])
  expect(restored.profile.avatar).toBe('')
  expect(restored.reader.size).toBe(26)
  expect(restored.progress).toEqual({})
  expect(restored.orders).toEqual([])
})
test('busca ignora acentos, encontra autor/categoria e tolera erro pequeno', () => {
  expect(searchBooks('silencio')[0].id).toBe(7)
  expect(searchBooks('Marina').length).toBeGreaterThan(1)
  expect(searchBooks('Fantasia').map((b) => b.id)).toEqual(expect.arrayContaining([3, 8]))
  expect(searchBooks('jardm')[0].id).toBe(1)
  expect(searchBooks('zzzzzzz')).toHaveLength(0)
})
test('retorno aceita somente caminhos da própria aplicação', () => {
  for (const path of [
    '//example.com',
    'https://example.com',
    '/\t/example.com',
    '/\n/example.com',
    '/\\example.com',
    'javascript:alert(1)',
  ])
    expect(safeReturnTo(path)).toBe('/biblioteca')
  expect(safeReturnTo('/checkout?teste=1')).toBe('/checkout?teste=1')
})
