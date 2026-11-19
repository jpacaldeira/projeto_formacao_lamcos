'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, ShoppingBag, Star } from 'lucide-react'
import type { Book } from '@/lib/books'
import { api, payload } from '@/lib/api-client'
import type { RemoteReview } from '@/lib/api-data'
import { searchBooks } from '@/lib/search'
import { money } from '@/lib/utils'

import { BookCover } from './book-cover'
import { ReviewAvatar } from './review-avatar'
import { BookCard } from './book-card'
import { HomeIntro } from './home-intro'
import { Button } from './ui/button'
import { useStore } from './store-provider'

function Shelf({ title, list }: { title: string; list: Book[] }) {
  const track = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  useEffect(() => {
    const element = track.current
    if (!element) return
    let frame = 0
    function measure() {
      const bounds = element!.getBoundingClientRect()
      const left = element!.scrollLeft > parseFloat(getComputedStyle(element!).paddingLeft) + 2
      const right =
        element!.scrollLeft + element!.clientWidth <
        element!.scrollWidth - parseFloat(getComputedStyle(element!).paddingRight) - 2
      const bookWidth = element!.firstElementChild?.getBoundingClientRect().width ?? 170
      const fadeWidth = Math.min(bookWidth * 1.35, bounds.width * 0.34)
      element!.style.setProperty('--shelf-fade-width', `${fadeWidth}px`)
      element!.style.setProperty('--shelf-left-fade', left ? '1' : '0')
      element!.style.setProperty('--shelf-right-fade', right ? '1' : '0')
      const measurements = Array.from(element!.children).map((child) => {
        const rect = child.getBoundingClientRect()
        const visible = Math.max(
          0,
          Math.min(rect.right, bounds.right) - Math.max(rect.left, bounds.left),
        )
        const center = rect.left + rect.width / 2
        const focus = Math.max(
          0,
          Math.min(
            1,
            left ? (center - bounds.left) / fadeWidth : 1,
            right ? (bounds.right - center) / fadeWidth : 1,
          ),
        )
        return {
          child: child as HTMLElement,
          presence: Math.min(1, visible / rect.width),
          focus,
          maskLeft: bounds.left - rect.left,
          maskRight: bounds.right - rect.left,
        }
      })
      for (const { child, presence, focus, maskLeft, maskRight } of measurements) {
        child.style.setProperty('--book-presence', presence.toFixed(3))
        child.style.setProperty('--book-focus', focus.toFixed(3))
        child.style.setProperty('--book-mask-left', `${maskLeft}px`)
        child.style.setProperty('--book-mask-right', `${maskRight}px`)
        child.dataset.partial = presence < 0.985 ? 'true' : 'false'
      }
      const next = { left, right }
      setEdges((previous) =>
        previous.left === next.left && previous.right === next.right ? previous : next,
      )
    }
    function queue() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    const observer = new ResizeObserver(queue)
    observer.observe(element)
    element.addEventListener('scroll', queue, { passive: true })
    measure()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      element.removeEventListener('scroll', queue)
    }
  }, [list])
  function move(direction: number) {
    const element = track.current
    if (!element) return
    const card = element.querySelector('.book-card')
    const pitch =
      (card?.getBoundingClientRect().width ?? 170) +
      parseFloat(getComputedStyle(element).columnGap || '24')
    const count = Math.max(1, Math.floor(element.clientWidth / pitch))
    element.scrollBy({
      left: direction * pitch * count,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return (
    <section className="shelf" aria-label={title}>
      <div className="section-heading">
        <h3 className="shelf-title">{title}</h3>
        <div className="shelf-controls">
          <Button
            size="icon"
            variant="ghost"
            disabled={!edges.left}
            onClick={() => move(-1)}
            aria-label={`Voltar em ${title}`}
          >
            <ChevronLeft size={20} />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            disabled={!edges.right}
            onClick={() => move(1)}
            aria-label={`Avançar em ${title}`}
          >
            <ChevronRight size={20} />
          </Button>
        </div>
      </div>
      <div
        className="shelf-window"
        data-left-edge={edges.left || undefined}
        data-right-edge={edges.right || undefined}
      >
        <div className="shelf-track" ref={track}>
          {list.map((book) => (
            <BookCard key={book.id} book={book} quickView />
          ))}
        </div>
      </div>
    </section>
  )
}
export function Catalog({ query }: { query: string }) {
  const { books, categories } = useStore()
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    const element = root.current
    if (!element) return
    let settled: ReturnType<typeof setTimeout>
    const moving = new Set<EventTarget>()
    function relevant(target: EventTarget | null) {
      return target === document || (target instanceof Node && element!.contains(target))
    }
    function finish() {
      clearTimeout(settled)
      moving.clear()
      delete element!.dataset.scrolling
    }
    function scrolling(event: Event) {
      if (!relevant(event.target)) return
      moving.add(event.target!)
      element!.dataset.scrolling = 'true'
      clearTimeout(settled)
      settled = setTimeout(finish, 160)
    }
    function ended(event: Event) {
      if (!relevant(event.target)) return
      moving.delete(event.target!)
      if (!moving.size) finish()
    }
    window.addEventListener('scroll', scrolling, { capture: true, passive: true })
    window.addEventListener('scrollend', ended, { capture: true, passive: true })
    return () => {
      finish()
      window.removeEventListener('scroll', scrolling, true)
      window.removeEventListener('scrollend', ended, true)
    }
  }, [])
  const results = searchBooks(query, books)
  return (
    <main className="page catalog-page" id="main" ref={root}>
      {query ? (
        <>
          <div className="catalog-intro">
            <h1>Resultados da pesquisa</h1>
            <p>
              {results.length} {results.length === 1 ? 'resultado' : 'resultados'} para “{query}”
            </p>
          </div>
          <Button asChild variant="ghost">
            <Link href="/">
              <ArrowLeft size={17} />
              Voltar ao catálogo
            </Link>
          </Button>
          {results.length ? (
            <div className="books-grid search-grid">
              {results.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h2>Nenhum livro encontrado</h2>
              <p>Experimente buscar pelo nome do autor ou por uma categoria.</p>
            </div>
          )}
        </>
      ) : (
        <>
          <HomeIntro />
          <section className="catalog-section" id="catalogo" aria-labelledby="catalog-title">
            <div className="catalog-intro">
              <h2 id="catalog-title">Explore o catálogo</h2>
            </div>
            <nav className="category-nav" aria-label="Categorias">
              {categories.map((category) => (
                <Link href={'/?q=' + encodeURIComponent(category)} key={category}>
                  {category}
                </Link>
              ))}
            </nav>
            <Shelf title="Para descobrir" list={books} />
            {!books.length && <p role="status">Ainda não há livros publicados no catálogo.</p>}
            <Shelf title="Entre uma leitura e outra" list={[...books].reverse()} />
            <Shelf
              title="Mundos para explorar"
              list={books.filter((book) =>
                book.category
                  .split(', ')
                  .some((category) => ['Fantasia', 'Mistério', 'Suspense'].includes(category)),
              )}
            />
          </section>
        </>
      )}
    </main>
  )
}

export function BookDetail({ book }: { book: Book }) {
  const { state, setState, notify, ready, libraryReady } = useStore()
  const [publicReviews, setPublicReviews] = useState<
    { id: number; rating: number; comment: string | null }[]
  >([])
  const [reviewError, setReviewError] = useState('')
  useEffect(() => {
    let active = true
    api(`/catalog/books/${book.id}/reviews`)
      .then((raw) => {
        if (active)
          setPublicReviews(
            payload<{ id: number; rating: number; comment: string | null }[]>(raw) ?? [],
          )
      })
      .catch((e) => {
        if (active) setReviewError(e.message)
      })
    return () => {
      active = false
    }
  }, [book.id])
  const owned = state.owned.includes(book.id)
  const { userId, role } = state
  useEffect(() => {
    if (!owned || userId === null || role !== 'reader') return
    const controller = new AbortController()
    void api(`/library/${book.id}/review`, { signal: controller.signal })
      .then((body) => {
        const review = payload<RemoteReview | null>(body)
        setState((current) => {
          if (controller.signal.aborted || current.userId !== userId) return current
          const reviews = { ...current.reviews }
          if (review)
            reviews[book.id] = {
              id: review.id,
              rating: review.rating,
              comment: review.comment ?? '',
            }
          else delete reviews[book.id]
          return { ...current, reviews }
        })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setReviewError(error.message)
      })
    return () => controller.abort()
  }, [book.id, owned, role, userId, setState])
  const inCart = state.cart.includes(book.id)
  const review = owned ? state.reviews[String(book.id)] : undefined
  const libraryLink = state.signedIn
    ? '/biblioteca/' + book.id
    : '/entrar?voltar=' + encodeURIComponent('/biblioteca/' + book.id)
  return (
    <main className="page detail-page restored-detail" id="main">
      <nav className="detail-breadcrumb" aria-label="Navegação do livro">
        <Link href="/">Catálogo</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <Link href={'/?q=' + encodeURIComponent(book.category)}>{book.category}</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">{book.title}</span>
      </nav>
      <div className="detail-top">
        <div className="detail-cover">
          <BookCover book={book} />
          <p className="detail-format">
            <BookOpen size={15} aria-hidden="true" /> E-book · {book.format}
          </p>
        </div>
        <div className="detail-copy">
          <h1>{book.title}</h1>
          <Link className="detail-author" href={'/?q=' + encodeURIComponent(book.author)}>
            por <span>{book.author}</span>
          </Link>
          <p className="synopsis">{book.synopsis}</p>
          <dl className="detail-quick-facts">
            <div>
              <dt>Formato</dt>
              <dd>{book.format}</dd>
            </div>
            <div>
              <dt>Páginas</dt>
              <dd>{book.pages}</dd>
            </div>
            <div>
              <dt>Idioma</dt>
              <dd>{book.language || 'Não informado'}</dd>
            </div>
          </dl>
          <div className="purchase-bar">
            <div>
              <span className="text-muted-foreground text-sm">Edição digital</span>
              <strong className="detail-price">{money(book.price)}</strong>
            </div>
            <div className="purchase-buttons">
              {!ready || (state.signedIn && !libraryReady) ? (
                <Button disabled>Carregando disponibilidade…</Button>
              ) : owned ? (
                <Button asChild>
                  <Link href={libraryLink}>Ver na minha biblioteca</Link>
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setState((s) =>
                        s.owned.includes(book.id) || s.cart.includes(book.id)
                          ? s
                          : { ...s, cart: [...s.cart, book.id] },
                      )
                      notify(
                        inCart
                          ? 'Este livro já está no carrinho.'
                          : 'Livro adicionado ao carrinho.',
                      )
                    }}
                  >
                    <ShoppingBag size={17} aria-hidden="true" />
                    {inCart ? 'No carrinho' : 'Adicionar ao carrinho'}
                  </Button>
                  <Button asChild>
                    <Link
                      href="/carrinho"
                      onClick={() =>
                        setState((s) =>
                          s.owned.includes(book.id) || s.cart.includes(book.id)
                            ? s
                            : { ...s, cart: [...s.cart, book.id] },
                        )
                      }
                    >
                      Comprar agora
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="detail-secondary">
        <section aria-labelledby="edition-title">
          <h2 id="edition-title">Sobre esta edição</h2>
          <dl className="edition-facts">
            <div>
              <dt>Categoria</dt>
              <dd>{book.category}</dd>
            </div>
            <div>
              <dt>Ano</dt>
              <dd>{book.year}</dd>
            </div>
            <div>
              <dt>Editora</dt>
              <dd>{book.publisher || 'Não informada'}</dd>
            </div>
            <div>
              <dt>Formato</dt>
              <dd>{book.format}</dd>
            </div>
          </dl>
        </section>
        <section aria-labelledby="reviews-title">
          <h2 id="reviews-title">Avaliações dos leitores</h2>
          {reviewError && <p role="alert">{reviewError}</p>}
          {publicReviews
            .filter((item) => item.id !== review?.id)
            .map((item) => (
              <article key={item.id} className="review-entry">
                <div aria-label={`${item.rating} de 5 estrelas`}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <Star
                      key={value}
                      size={15}
                      fill={value <= item.rating ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <p>{item.comment || 'Avaliação sem comentário.'}</p>
              </article>
            ))}
          {review ? (
            <article className="review-entry">
              <div className="review-author">
                <ReviewAvatar
                  key={state.profile.avatar}
                  src={state.profile.avatar}
                  name={state.profile.name}
                />
                <strong>{state.profile.name}</strong>
              </div>
              <div className="review-rating" aria-label={`${review.rating} de 5 estrelas`}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <Star
                    key={value}
                    size={15}
                    fill={value <= review.rating ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <p>{review.comment || 'Avaliação sem comentário.'}</p>
              <small>Sua avaliação</small>
            </article>
          ) : (
            <div className="review-empty">
              <p>
                {publicReviews.length
                  ? 'Compartilhe também sua leitura.'
                  : 'Esta história ainda não tem avaliações. A sua pode ser a primeira.'}
              </p>
              {owned ? (
                <Link
                  href={
                    state.signedIn
                      ? libraryLink + '#avaliacao'
                      : '/entrar?voltar=' +
                        encodeURIComponent('/biblioteca/' + book.id + '#avaliacao')
                  }
                >
                  Avaliar na minha biblioteca
                </Link>
              ) : (
                <p className="mt-3 text-sm">
                  Quem tem o livro na biblioteca pode compartilhar sua leitura.
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
