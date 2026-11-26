'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Eye, Feather, Heart, Pencil, Star, UserRound } from 'lucide-react'
import type { Book } from '@/lib/books'
import { BookCover } from './book-cover'
import { Button } from './ui/button'

export function UserInitials({ name }: { name: string }) {
  return (
    <span>
      {name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0] || '')
        .join('')
        .toLocaleUpperCase('pt-BR')}
    </span>
  )
}

type FavoriteAuthor = { id?: number | null; name: string; photo?: string }
export type ProfileReview = {
  bookId: number
  title: string
  rating: number
  comment: string | null
  author?: string
  book?: Book
  coverUrl?: string
}
type ProfileLayoutProps = {
  name: string
  avatar?: string
  createdAt: string
  readCount: number | null
  favoriteBook?: Book | null
  favoriteAuthor?: FavoriteAuthor | null
  reviews: ProfileReview[]
  owner?: { id: number | null; libraryCount: number; reviewStatus: 'loading' | 'ready' | 'error' }
  ownPreview?: boolean
}

const monthYear = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })

function Portrait({ name, src, className }: { name: string; src?: string; className: string }) {
  const [failedSrc, setFailedSrc] = useState<string>()
  return (
    <span className={className} aria-hidden="true">
      {src && src !== failedSrc ? (
        <img src={src} alt="" onError={() => setFailedSrc(src)} />
      ) : <UserInitials name={name} />}
    </span>
  )
}

function ReviewRow({ review, editable }: { review: ProfileReview; editable: boolean }) {
  const href = '/livros/' + review.bookId
  return (
    <article className="restored-profile-review">
      <Link href={href} className="restored-profile-review-cover" aria-label={'Ver ' + review.title}>
        {review.book ? (
          <BookCover book={review.book} miniature />
        ) : review.coverUrl ? (
          <img className="restored-profile-review-thumbnail" src={review.coverUrl} alt="" loading="lazy" />
        ) : (
          <span className="restored-profile-review-thumbnail" aria-hidden="true"><BookOpen size={20} /></span>
        )}
      </Link>
      <div className="restored-profile-review-copy">
        <div className="restored-profile-review-title">
          <h3><Link href={href}>{review.title}</Link></h3>
          <span className="restored-profile-rating" role="img" aria-label={review.rating + ' de 5 estrelas'}>
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} size={16} fill={i < review.rating ? 'currentColor' : 'none'} aria-hidden="true" />
            ))}
          </span>
        </div>
        {review.author && <p className="restored-profile-review-author">{review.author}</p>}
        <p className="restored-profile-review-text">{review.comment || 'Avaliação sem comentário.'}</p>
        {editable && (
          <Link href={'/biblioteca/' + review.bookId} className="restored-account-text-link">
            Editar avaliação
          </Link>
        )}
      </div>
    </article>
  )
}

export function ReaderProfileLayout({
  name,
  avatar,
  createdAt,
  readCount,
  favoriteBook,
  favoriteAuthor,
  reviews,
  owner,
  ownPreview = false,
}: ProfileLayoutProps) {
  const router = useRouter()
  const date = new Date(createdAt.slice(0, 10) + 'T12:00:00')
  const memberSince = Number.isNaN(date.getTime()) ? '' : monthYear.format(date)
  const reviewStatus = owner?.reviewStatus ?? 'ready'
  const showFavorites = owner || favoriteBook || favoriteAuthor

  return (
    <main className="restored-profile" id="main">
      <div className="restored-profile-banner" aria-hidden="true" />
      <section className="restored-profile-band" aria-label="Identidade do leitor">
        <div className="restored-profile-stage">
          <div className="restored-profile-identity">
            <Portrait name={name} src={avatar} className="restored-profile-avatar" />
            <div className="restored-profile-name">
              <h1>{name}</h1>
              <p>{memberSince ? 'Leitor · Desde ' + memberSince : 'Leitor'}</p>
            </div>
            {(owner || ownPreview) && (
              <div className="restored-profile-actions">
                {owner?.id && (
                  <Button variant="outline" onClick={() => router.push('/leitores/' + owner.id)}>
                    <Eye size={18} /> Ver como visitante
                  </Button>
                )}
                {owner && (
                  <Button asChild>
                    <Link href="/configuracoes"><Pencil size={18} /> Editar perfil</Link>
                  </Button>
                )}
                {ownPreview && (
                  <Button asChild variant="outline">
                    <Link href="/perfil"><ArrowLeft size={18} /> Voltar ao meu perfil</Link>
                  </Button>
                )}
              </div>
            )}
          </div>
          {(readCount !== null || owner) && (
            <div className="restored-profile-stats">
              <dl>
                {readCount !== null && (
                  <div>
                    <dt>livros<br />concluídos</dt>
                    <dd>{readCount}</dd>
                  </div>
                )}
                {owner && (
                  <div>
                    <dt>livros na<br />biblioteca</dt>
                    <dd>{owner.libraryCount}</dd>
                  </div>
                )}
              </dl>
              {owner && <span className="restored-profile-view"><UserRound size={18} /> Minha conta</span>}
            </div>
          )}
        </div>
      </section>
      <div className="page restored-profile-content">
        {showFavorites && (
          <section aria-labelledby="profile-favorites-title">
            <div className="restored-profile-heading">
              <div>
                <h2 id="profile-favorites-title">Histórias que ficam</h2>
                <p>{owner ? 'Um pouco do seu gosto pela leitura.' : 'Os favoritos deste leitor.'}</p>
              </div>
              {owner && (
                <Link className="restored-account-text-link" href="/configuracoes#favoritos">
                  Escolher favoritos
                </Link>
              )}
            </div>
            <div className="restored-profile-favorites">
              {(favoriteBook || owner) && (
                <article className="restored-profile-favorite">
                  <p className="restored-profile-favorite-label"><Heart size={21} /> Livro favorito</p>
                  {favoriteBook ? (
                    <Link href={'/livros/' + favoriteBook.id} className="restored-profile-favorite-body">
                      <BookCover book={favoriteBook} />
                      <div>
                        <h3>{favoriteBook.title}</h3>
                        <p>{favoriteBook.author}</p>
                        <small>{favoriteBook.category}</small>
                      </div>
                    </Link>
                  ) : (
                    <p className="restored-profile-empty">Você ainda não escolheu um livro favorito.</p>
                  )}
                </article>
              )}
              {(favoriteAuthor || owner) && (
                <article className="restored-profile-favorite">
                  <p className="restored-profile-favorite-label"><Feather size={21} /> Autor favorito</p>
                  {favoriteAuthor ? (
                    <Link
                      href={favoriteAuthor.id
                        ? '/catalogo?authorId=' + favoriteAuthor.id
                        : '/?q=' + encodeURIComponent(favoriteAuthor.name)}
                      className="restored-profile-favorite-body"
                    >
                      <Portrait
                        name={favoriteAuthor.name}
                        src={favoriteAuthor.photo}
                        className="restored-profile-author"
                      />
                      <div>
                        <h3>{favoriteAuthor.name}</h3>
                        {owner && <p>Uma voz que você gosta de acompanhar.</p>}
                      </div>
                    </Link>
                  ) : (
                    <p className="restored-profile-empty">Você ainda não escolheu um autor favorito.</p>
                  )}
                </article>
              )}
            </div>
          </section>
        )}
        <section className="restored-profile-reviews" aria-labelledby="profile-reviews-title">
          <div className="restored-profile-heading">
            <div>
              <h2 id="profile-reviews-title">Avaliações</h2>
              {owner && <p>Suas impressões sobre as histórias que leu.</p>}
            </div>
            {reviewStatus === 'ready' && (
              <span>{reviews.length} {reviews.length === 1 ? 'avaliação' : 'avaliações'}</span>
            )}
          </div>
          {reviewStatus === 'loading' ? (
            <p role="status">Carregando avaliações…</p>
          ) : reviewStatus === 'error' ? (
            <p role="alert">Não foi possível carregar suas avaliações.</p>
          ) : reviews.length ? (
            reviews.map((review) => <ReviewRow key={review.bookId} review={review} editable={!!owner} />)
          ) : (
            <div className="restored-profile-empty-reviews">
              <Star size={24} aria-hidden="true" />
              <div>
                <h3>{owner ? 'Suas próximas impressões ficam aqui.' : 'Este leitor ainda não compartilhou avaliações.'}</h3>
                {owner && <p>Abra um livro da biblioteca e registre sua avaliação.</p>}
              </div>
              {owner && (
                <Button asChild variant="outline">
                  <Link href="/biblioteca">Meus livros <ArrowRight size={17} /></Link>
                </Button>
              )}
            </div>
          )}
        </section>
        {owner && (
          <p className="restored-profile-local-note">
            Seu perfil e suas avaliações são salvos na sua conta.
          </p>
        )}
      </div>
    </main>
  )
}
