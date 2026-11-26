'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { LockKeyhole } from 'lucide-react'
import { api, ApiError, assetUrl, payload } from '@/lib/api-client'
import { mapBook, type RemoteBook } from '@/lib/api-data'
import { ReaderProfileLayout } from './reader-profile-layout'
import { useStore } from './store-provider'
import { Button } from './ui/button'

type PublicReader = {
  id: number
  fullName: string | null
  avatarUrl: string | null
  createdAt: string
  favoriteBook: RemoteBook | null
  favoriteAuthor: { id: number; name: string; photoUrl: string | null } | null
  readCount: number | null
  reviews: {
    bookId: number
    bookTitle: string
    bookCoverUrl?: string | null
    bookAuthor?: string
    rating: number
    comment: string | null
  }[]
}
type Result =
  | { id: number; profile: PublicReader }
  | { id: number; error: string; unavailable: boolean }

export function PublicProfile({ id }: { id: number }) {
  const { userId, books } = useStore()
  const [result, setResult] = useState<Result | null>(null)
  const ownPreview = userId === id
  useEffect(() => {
    const controller = new AbortController()
    api('/readers/' + id, { signal: controller.signal })
      .then((raw) => {
        if (!controller.signal.aborted) setResult({ id, profile: payload<PublicReader>(raw) })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setResult({
          id,
          unavailable: error instanceof ApiError && error.status === 404,
          error: error instanceof Error ? error.message : 'Não foi possível carregar o perfil.',
        })
      })
    return () => controller.abort()
  }, [id])

  if (result?.id !== id)
    return (
      <main id="main" className="page empty-state" aria-busy="true">
        <p role="status">Carregando perfil…</p>
      </main>
    )

  if ('error' in result)
    return (
      <main id="main" className="page empty-state">
        {result.unavailable && <LockKeyhole size={34} aria-hidden="true" />}
        <h1>{result.unavailable ? 'Este perfil é privado ou não está disponível.' : result.error}</h1>
        <Button asChild variant="outline">
          {ownPreview ? <Link href="/perfil">Voltar ao meu perfil</Link> : <Link href="/">Voltar ao catálogo</Link>}
        </Button>
      </main>
    )

  const { profile } = result
  const favoriteBook = profile.favoriteBook ? mapBook(profile.favoriteBook) : null
  const author = profile.favoriteAuthor
  const booksById = new Map(books.map((book) => [book.id, book]))
  if (favoriteBook) booksById.set(favoriteBook.id, favoriteBook)

  return (
    <ReaderProfileLayout
      name={profile.fullName || 'Leitor'}
      avatar={assetUrl(profile.avatarUrl)}
      createdAt={profile.createdAt}
      readCount={profile.readCount}
      favoriteBook={favoriteBook}
      favoriteAuthor={author ? { id: author.id, name: author.name, photo: assetUrl(author.photoUrl) } : null}
      reviews={profile.reviews.map((review) => {
        const book = booksById.get(review.bookId)
        return {
          bookId: review.bookId,
          title: review.bookTitle,
          author: review.bookAuthor || book?.author,
          rating: review.rating,
          comment: review.comment,
          book,
          coverUrl: assetUrl(review.bookCoverUrl),
        }
      })}
      ownPreview={ownPreview}
    />
  )
}
