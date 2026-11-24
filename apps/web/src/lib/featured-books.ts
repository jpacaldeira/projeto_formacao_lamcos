let memorySeed: number | undefined
export function visitSeed() {
  // The catalog can remount during client navigation within the same document.
  if (memorySeed !== undefined) return memorySeed
  try {
    const navigation = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined
    const stored =
      navigation?.type === 'reload' ? null : sessionStorage.getItem('orelha.home.selection.v1')
    const savedSeed = Number(stored)
    if (
      stored !== null &&
      Number.isInteger(savedSeed) &&
      savedSeed >= 0 &&
      savedSeed <= 0xffffffff
    )
      return (memorySeed = savedSeed)
    memorySeed = crypto.getRandomValues(new Uint32Array(1))[0]
    sessionStorage.setItem('orelha.home.selection.v1', String(memorySeed))
  } catch {
    memorySeed ??= Math.floor(Math.random() * 0x100000000)
  }
  return memorySeed
}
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
