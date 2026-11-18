// A visit seed keeps discovery varied without reshuffling during navigation.
export function featuredBooks<T extends { id: number }>(
  books: readonly T[],
  seed: number,
  count = 5,
): T[] {
  const rank = (id: number) => {
    let value = (id ^ seed) >>> 0
    value = Math.imul(value ^ (value >>> 16), 0x45d9f3b)
    value = Math.imul(value ^ (value >>> 16), 0x45d9f3b)
    return (value ^ (value >>> 16)) >>> 0
  }
  return [...new Map(books.map((book) => [book.id, book])).values()]
    .sort((a, b) => rank(a.id) - rank(b.id) || a.id - b.id)
    .slice(0, Math.max(0, count))
}
