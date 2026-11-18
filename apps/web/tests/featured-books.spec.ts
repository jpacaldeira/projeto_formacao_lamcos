import { test, expect } from '@playwright/test'
import { featuredBooks } from '../src/lib/featured-books'
test('seleção é estável por seed, varia entre visitas e não altera o catálogo', () => {
  const books = Array.from({ length: 20 }, (_, i) => ({ id: i + 1 }))
  const before = [...books]
  const selected = featuredBooks(books, 42)
  expect(selected).toEqual(featuredBooks([...books].reverse(), 42))
  expect(selected).not.toEqual(featuredBooks(books, 99))
  expect(new Set(selected.map((b) => b.id)).size).toBe(5)
  expect(books).toEqual(before)
  expect(featuredBooks([{ id: 1 }, { id: 1 }, { id: 2 }], 42)).toHaveLength(2)
  expect(featuredBooks([], 42)).toEqual([])
})
