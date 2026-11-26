import { books, type Book } from './books'
import { normalize } from './utils'
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}
export function searchBooks(query: string, catalog: Book[] = books): Book[] {
  const q = normalize(query).slice(0, 120)
  if (!q) return catalog
  const tokens = q.split(/\s+/)
  const scored = catalog.map((book) => {
    const title = normalize(book.title),
      author = normalize(book.author),
      text = `${title} ${author} ${normalize(book.category)}`
    let score = 0
    if (title === q) score += 100
    if (title.startsWith(q)) score += 50
    if (text.includes(q)) score += 30
    const words = text.split(/\s+/)
    for (const token of tokens) {
      if (words.some((w) => w.startsWith(token))) score += 10
      else if (
        token.length > 3 &&
        words.some((w) => distance(token, w.slice(0, token.length)) <= 1)
      )
        score += 3
      else return { book, score: 0 }
    }
    return { book, score }
  })
  return scored
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.book.title.localeCompare(b.book.title, 'pt-BR'))
    .map((x) => x.book)
}

export const catalogFilterNames = ['authorId', 'categoryId', 'minPrice', 'maxPrice'] as const

export function hasCatalogFilters(params: Pick<URLSearchParams, 'has'>) {
  return catalogFilterNames.some((name) => params.has(name)) || params.has('page')
}

export function catalogId(raw: string | null) {
  return raw && /^[1-9]\d*$/.test(raw) && Number(raw) <= 2147483647 ? raw : ''
}

export function parsePriceRange(min: string, max: string) {
  const params = new URLSearchParams()
  for (const [name, value] of [['minPrice', min], ['maxPrice', max]]) {
    if (!value.trim()) continue
    if (!/^\d{1,6}(?:[,.]\d{1,2})?$/.test(value.trim()))
      return { filters: '', error: 'Informe um preço entre R$ 0 e R$ 999.999,99, com até duas casas decimais.' }
    params.set(name, String(Number(value.trim().replace(',', '.'))))
  }
  if (params.has('minPrice') && params.has('maxPrice') &&
      Number(params.get('minPrice')) > Number(params.get('maxPrice')))
    return { filters: '', error: 'O preço mínimo deve ser menor ou igual ao máximo.' }
  return { filters: params.toString(), error: '' }
}
