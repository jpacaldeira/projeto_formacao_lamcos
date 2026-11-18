'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api, assetUrl, payload } from '@/lib/api-client'
import { mapBook, type RemoteBook } from '@/lib/api-data'
import { BookCover } from './book-cover'
type PublicReader = {
  id: number
  fullName: string | null
  avatarUrl: string | null
  createdAt: string
  favoriteBook: RemoteBook | null
  favoriteAuthor: { id: number; name: string; photoUrl: string | null } | null
  readCount: number | null
  reviews: {
    id: number
    bookId: number
    bookTitle: string
    rating: number
    comment: string | null
  }[]
}
export function PublicProfile({ id }: { id: number }) {
  const [profile, setProfile] = useState<PublicReader | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    setProfile(null)
    setError('')
    if (!Number.isSafeInteger(id) || id < 1) {
      setError('Perfil não encontrado.')
      return
    }
    api(`/readers/${id}`)
      .then((raw) => {
        if (active) setProfile(payload<PublicReader>(raw))
      })
      .catch((e) => {
        if (active)
          setError(e.status === 404 ? 'Este perfil é privado ou não está disponível.' : e.message)
      })
    return () => {
      active = false
    }
  }, [id])
  if (!profile)
    return (
      <main id="main" className="page empty-state">
        <h1>{error || 'Carregando perfil…'}</h1>
        <Link href="/">Voltar ao catálogo</Link>
      </main>
    )
  const book = profile.favoriteBook ? mapBook(profile.favoriteBook) : null
  return (
    <main id="main" className="restored-profile">
      <div className="restored-profile-banner" aria-hidden="true" />
      <section className="restored-profile-band">
        <div className="restored-profile-stage">
          <div className="restored-profile-identity">
            <span className="restored-profile-avatar">
              {profile.avatarUrl ? (
                <img src={assetUrl(profile.avatarUrl)} alt="" />
              ) : (
                <span>{(profile.fullName || 'Leitor').slice(0, 2).toUpperCase()}</span>
              )}
            </span>
            <div className="restored-profile-name">
              <h1>{profile.fullName || 'Leitor'}</h1>
              <p>Perfil do leitor</p>
            </div>
          </div>
          {profile.readCount !== null && <p>{profile.readCount} livros concluídos</p>}
        </div>
      </section>
      <div className="page restored-profile-content">
        <section>
          <h2>Histórias que ficam</h2>
          <div className="restored-profile-favorites">
            {book && (
              <article className="restored-profile-favorite">
                <BookCover book={book} miniature />
                <div>
                  <h3>{book.title}</h3>
                  <p>{book.author}</p>
                  <Link href={'/livros/' + book.id}>Ver livro favorito</Link>
                </div>
              </article>
            )}
            {profile.favoriteAuthor && (
              <article className="restored-profile-favorite">
                <div>
                  <h3>{profile.favoriteAuthor.name}</h3>
                  <p>Autor favorito</p>
                </div>
              </article>
            )}
          </div>
        </section>
        <section>
          <h2>Avaliações</h2>
          {profile.reviews.length ? (
            profile.reviews.map((review) => (
              <article key={review.id} className="review-entry">
                <Link href={'/livros/' + review.bookId}>{review.bookTitle}</Link>
                <p>{review.rating} de 5 estrelas</p>
                <p>{review.comment || 'Avaliação sem comentário.'}</p>
              </article>
            ))
          ) : (
            <p>Este leitor ainda não compartilhou avaliações.</p>
          )}
        </section>
      </div>
    </main>
  )
}
