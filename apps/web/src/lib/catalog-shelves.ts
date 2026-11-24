import type { Book, BookCategory } from './books'
import { featuredBooks } from './featured-books'

const MIN_GENRE_BOOKS = 4
const MIN_DISCOVERY_BOOKS = 4

export function catalogShelves(books: readonly Book[], seed: number) {
  const ranked = featuredBooks(books, seed, books.length)
  const recent = ranked
    .map((book) => ({ book, added: Date.parse(book.createdAt ?? '') }))
    .filter(({ added }) => Number.isFinite(added))
    .sort((a, b) => b.added - a.added || b.book.id - a.book.id)
    .slice(0, Math.min(8, Math.max(1, Math.ceil(ranked.length / 4))))
    .map(({ book }) => book)
  const recentIds = new Set(recent.map(({ id }) => id))
  const available = ranked.filter(({ id }) => !recentIds.has(id))

  const groups = new Map<number, BookCategory & { books: Book[] }>()
  for (const book of available) {
    for (const category of book.categories ?? []) {
      const group = groups.get(category.id)
      if (group) group.books.push(book)
      else groups.set(category.id, { ...category, books: [book] })
    }
  }

  const genreLimit = Math.min(8, available.length - MIN_DISCOVERY_BOOKS)
  const eligible = [...groups.values()].filter(({ books }) => books.length >= MIN_GENRE_BOOKS)
  const category =
    genreLimit >= MIN_GENRE_BOOKS ? featuredBooks(eligible, seed, 1)[0] : undefined
  const genre = category && { ...category, books: category.books.slice(0, genreLimit) }
  const genreIds = new Set(genre?.books.map(({ id }) => id))
  const discoverable = available.filter(({ id }) => !genreIds.has(id)).reverse()
  // With room for variety, leave at least one eligible title for a later visit.
  const discoveryLimit =
    discoverable.length > MIN_DISCOVERY_BOOKS ? discoverable.length - 1 : discoverable.length
  const discovery = discoverable.slice(0, Math.min(12, discoveryLimit))

  return { featured: ranked.slice(0, 5), recent, genre, discovery }
}
