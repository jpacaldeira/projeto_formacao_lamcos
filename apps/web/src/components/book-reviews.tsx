'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { api, assetUrl, payload } from '@/lib/api-client'
import type { RemoteReview } from '@/lib/api-data'
import { ReviewAvatar } from './review-avatar'
import { useStore } from './store-provider'

type PublicReview = RemoteReview & {
  createdAt?: string | null
  reader?: { id: number; fullName: string | null; avatarUrl: string | null } | null
}

const reviewDate = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'medium',
  timeZone: 'America/Sao_Paulo',
})

function ReviewCard({
  name, avatar, profileHref, createdAt, rating, comment, own,
}: {
  name?: string | null
  avatar?: string
  profileHref?: string
  createdAt?: string | null
  rating: number
  comment: string | null
  own?: boolean
}) {
  const displayName = name?.trim() || 'Leitor da Orelha'
  const date = createdAt && Date.parse(createdAt)
  return (
    <article className="review-entry">
      <div className="review-entry-header">
        <div className="review-author">
          <ReviewAvatar src={avatar} name={name} />
          <div className="review-identity">
            {profileHref ? <Link href={profileHref}>{displayName}</Link> : <strong>{displayName}</strong>}
            {own ? <small>Sua avaliação</small> : typeof date === 'number' && Number.isFinite(date) && (
              <time dateTime={createdAt ?? undefined}>{reviewDate.format(date)}</time>
            )}
          </div>
        </div>
        <div className="review-rating" role="img" aria-label={`${rating} de 5 estrelas`}>
          {[1, 2, 3, 4, 5].map((value) => (
            <Star key={value} size={15} fill={value <= rating ? 'currentColor' : 'none'}
              className={value > rating ? 'review-star-empty' : undefined} aria-hidden="true" />
          ))}
        </div>
      </div>
      {comment && <p className="review-comment">{comment}</p>}
    </article>
  )
}

export function BookReviews({ bookId, owned }: { bookId: number; owned: boolean }) {
  const { state, setState, ready, libraryReady } = useStore()
  const [publicReviews, setPublicReviews] = useState<PublicReview[]>()
  const [publicError, setPublicError] = useState('')
  const [ownError, setOwnError] = useState<{ userId: number; message: string }>()
  const { userId } = state
  const canReview = state.role === 'reader' && owned && userId !== null
  const own = canReview ? state.reviews[bookId] : undefined
  const sessionPending = !ready || (state.signedIn && !libraryReady)

  useEffect(() => {
    const controller = new AbortController()
    api(`/catalog/books/${bookId}/reviews`, { signal: controller.signal })
      .then((raw) => {
        if (!controller.signal.aborted) setPublicReviews(payload<PublicReview[]>(raw) ?? [])
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) setPublicError(error.message)
      })
    return () => controller.abort()
  }, [bookId])

  useEffect(() => {
    if (!canReview || userId === null) return
    const controller = new AbortController()
    api(`/library/${bookId}/review`, { signal: controller.signal })
      .then((body) => {
        const review = payload<RemoteReview | null>(body)
        setState((current) => {
          if (controller.signal.aborted || current.userId !== userId) return current
          const reviews = { ...current.reviews }
          if (review) reviews[bookId] = { id: review.id, rating: review.rating, comment: review.comment ?? '' }
          else delete reviews[bookId]
          return { ...current, reviews }
        })
        if (!controller.signal.aborted) setOwnError(undefined)
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) setOwnError({ userId, message: error.message })
      })
    return () => controller.abort()
  }, [bookId, canReview, setState, userId])

  return (
    <section className="book-reviews" aria-labelledby="reviews-title">
      <div className="reviews-heading">
        <h2 id="reviews-title">Avaliações dos leitores</h2>
        {canReview && (
          <Link className="review-action" href={`/biblioteca/${bookId}#avaliacao`}>
            {own ? 'Editar avaliação' : 'Avaliar livro'}
          </Link>
        )}
      </div>
      {publicError && <p className="review-list-error" role="alert">{publicError}</p>}
      {canReview && ownError?.userId === userId && <p className="review-list-error" role="alert">{ownError.message}</p>}
      {own && (
        <ReviewCard own name={state.profile.name} avatar={state.profile.avatar} rating={own.rating} comment={own.comment} />
      )}
      {publicReviews
        ?.filter((item) => item.id !== own?.id)
        .map(({ id, rating, comment, createdAt, reader }) => (
          <ReviewCard key={id} name={reader?.fullName} avatar={assetUrl(reader?.avatarUrl)}
            profileHref={reader ? `/leitores/${reader.id}` : undefined}
            createdAt={createdAt} rating={rating} comment={comment} />
        ))}
      {!publicReviews && !publicError && <p className="reviews-caption" role="status">Carregando avaliações…</p>}
      {publicReviews?.length === 0 && !own && <p className="reviews-caption">Este livro ainda não tem avaliações.</p>}
      {!sessionPending && !canReview && publicReviews && (
        <p className="reviews-caption">Quem tem este livro na biblioteca pode avaliá-lo.</p>
      )}
    </section>
  )
}
