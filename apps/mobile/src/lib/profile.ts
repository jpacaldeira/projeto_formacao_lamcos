import { getLibrary, type LibraryEntry } from './account'
import { requestApi } from './api'
import type { Book, NamedRelation } from './catalog'
import type { ReaderIdentity } from './reviews'

export type ProfileReview = { id: number; bookId: number; bookTitle: string; bookAuthor: string; rating: number; comment: string | null }
export type ReaderProfile = ReaderIdentity & {
  createdAt: string
  favoriteBook: Book | null
  favoriteAuthor: NamedRelation | null
  readCount: number | null
  reviews: ProfileReview[]
}

export async function getReaderProfile(id: number, signal: AbortSignal) {
  const { data } = await requestApi<{ data: ReaderProfile }>('/readers/' + id, { signal })
  return data
}

export async function getProfileLibrary(token: string, signal: AbortSignal) {
  const entries = new Map<number, LibraryEntry>()
  for (let page = 1; ; page++) {
    const result = await getLibrary(token, page, signal, true)
    for (const entry of result.data) entries.set(entry.book.id, entry)
    if (page >= result.metadata.lastPage) return [...entries.values()]
  }
}
