import { requestApi, type ApiPage } from './api'

export type ReaderIdentity = { id: number; fullName: string | null; avatarUrl: string | null }
type Review = { id: number; rating: number; comment: string | null; createdAt: string }
export type PublicReview = Review & { reader: ReaderIdentity | null }
export type OwnReview = Review & { moderationStatus: 'visible' | 'hidden'; hiddenReason: string | null }

export function getBookReviews(id: number, page: number, signal: AbortSignal) {
  return requestApi<ApiPage<PublicReview>>('/catalog/books/' + id + '/reviews?perPage=8&page=' + page, { signal })
}

export async function getOwnReview(id: number, token: string, signal: AbortSignal) {
  const result = await requestApi<{ data: OwnReview | null }>('/library/' + id + '/review', { token, signal })
  return result.data
}

export async function saveReview(id: number, token: string, method: 'POST' | 'PATCH', rating: number, comment: string) {
  const result = await requestApi<{ data: OwnReview }>('/library/' + id + '/review', {
    token, method, body: { rating, comment: comment.trim() || null },
  })
  return result.data
}

export function removeReview(id: number, token: string) {
  return requestApi<void>('/library/' + id + '/review', { method: 'DELETE', token })
}
