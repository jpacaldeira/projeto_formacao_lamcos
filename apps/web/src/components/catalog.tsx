'use client'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, ChevronLeft, ChevronRight, ShoppingBag, Star } from 'lucide-react'
import { api, payload } from '@/lib/api-client'
import type { Book } from '@/lib/books'
import { catalogShelves } from '@/lib/catalog-shelves'
import { visitSeed } from '@/lib/featured-books'
import { money } from '@/lib/utils'

import { BookCover } from './book-cover'
import { BookReviews } from './book-reviews'
import { CatalogResults } from './catalog-results'
import { hasCatalogFilters } from '@/lib/search'
import { BookCard } from './book-card'
import { HomeIntro } from './home-intro'
import { Button } from './ui/button'
import { useStore } from './store-provider'

function edgeFade(distance: number, fadeDistance: number) {
  const ratio = Math.min(1, distance / fadeDistance)
  return ratio * ratio * (3 - 2 * ratio)
}

function Shelf({ title, list }: { title: string; list: Book[] }) {
  const track = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  useEffect(() => {
    const element = track.current
    if (!element) return
    let frame = 0
    function measure() {
      const bounds = element!.getBoundingClientRect()
      const maxScroll = Math.max(0, element!.scrollWidth - element!.clientWidth)
      const scrollLeft = Math.max(0, Math.min(element!.scrollLeft, maxScroll))
      const remaining = maxScroll - scrollLeft
      const left = scrollLeft > 2
      const right = remaining > 2
      const bookWidth = element!.firstElementChild?.getBoundingClientRect().width ?? 170
      const fadeWidth = Math.max(1, Math.min(bookWidth * 1.55, bounds.width * 0.38))
      const fadeDistance = Math.max(1, fadeWidth * 0.7)
      const leftFade = edgeFade(scrollLeft, fadeDistance)
      const rightFade = edgeFade(remaining, fadeDistance)
      const measurements = Array.from(element!.children).map((child) => {
        const rect = child.getBoundingClientRect()
        const visible = Math.max(
          0,
          Math.min(rect.right, bounds.right) - Math.max(rect.left, bounds.left),
        )
        const center = rect.left + rect.width / 2
        const leftShade = leftFade * Math.max(0, 1 - (center - bounds.left) / fadeWidth)
        const rightShade = rightFade * Math.max(0, 1 - (bounds.right - center) / fadeWidth)
        const focus = 1 - Math.min(1, Math.max(leftShade, rightShade))
        return {
          child: child as HTMLElement,
          presence: Math.min(1, visible / rect.width),
          focus,
          maskLeft: bounds.left - rect.left,
          maskRight: bounds.right - rect.left,
        }
      })
      element!.style.setProperty('--shelf-fade-width', `${fadeWidth}px`)
      element!.style.setProperty('--shelf-left-fade', leftFade.toFixed(4))
      element!.style.setProperty('--shelf-right-fade', rightFade.toFixed(4))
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
export function Catalog({ query, showAll = false }: { query: string; showAll?: boolean }) {
  const { books, categories } = useStore()
  const root = useRef<HTMLElement>(null)
  const [seed, setSeed] = useState<number | null>(null)
  const search = useSearchParams()
  const isHome = !query.trim() && !showAll && !hasCatalogFilters(search)
  const shelves = useMemo(
    () => (isHome && seed !== null ? catalogShelves(books, seed) : null),
    [isHome, books, seed],
  )
  useLayoutEffect(() => {
    if (isHome) setSeed(visitSeed())
  }, [isHome])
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
  if (isHome && !shelves)
    return <main className="page catalog-page" id="main" ref={root} aria-busy="true" />

  return (
    <main className="page catalog-page" id="main" ref={root}>
      {!shelves ? (
        <CatalogResults query={query} />
      ) : (
        <>
          <HomeIntro selected={shelves.featured} />
          <section className="catalog-section" id="catalogo" aria-labelledby="catalog-title">
            <div className="catalog-intro flex flex-wrap items-center justify-between gap-2">
              <h2 id="catalog-title">Explore o catálogo</h2>
              {books.length > 0 && (
                <Button asChild variant="ghost">
                  <Link href="/catalogo">Ver catálogo completo</Link>
                </Button>
              )}
            </div>
            <nav className="category-nav" aria-label="Categorias">
              {categories.map(({ id, name }) => (
                <Link href={'/catalogo?categoryId=' + id} key={id}>
                  {name}
                </Link>
              ))}
            </nav>
            {shelves.recent.length > 0 && <Shelf title="Adicionados recentemente" list={shelves.recent} />}
            {shelves.discovery.length > 0 && <Shelf title="Para descobrir" list={shelves.discovery} />}
            {shelves.genre && <Shelf title={`Explore ${shelves.genre.name}`} list={shelves.genre.books} />}
            {!books.length && <p role="status">Ainda não há livros publicados no catálogo.</p>}
          </section>
        </>
      )}
    </main>
  )
}

const ratingFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

export function BookDetail({ book }: { book: Book }) {
  const { state, setState, notify, ready, libraryReady } = useStore()
  const [latestRating, setLatestRating] = useState<Book['averageRating']>()
  useEffect(() => {
    const controller = new AbortController()
    // O catálogo e a biblioteca guardam cópias do livro durante a sessão.
    void api(`/catalog/books/${book.id}`, { signal: controller.signal })
      .then((body) => {
        if (!controller.signal.aborted) {
          setLatestRating(payload<Pick<Book, 'averageRating'>>(body).averageRating)
        }
      })
      .catch(() => {})
    return () => controller.abort()
  }, [book.id])

  const averageRating = latestRating === undefined ? book.averageRating : latestRating
  const score = averageRating == null ? null : ratingFormat.format(averageRating)
  const owned = state.owned.includes(book.id)
  const inCart = state.cart.includes(book.id)
  const libraryLink = state.signedIn
    ? '/biblioteca/' + book.id
    : '/entrar?voltar=' + encodeURIComponent('/biblioteca/' + book.id)
  return (
    <main className="page detail-page restored-detail" id="main">
      <nav className="detail-breadcrumb" aria-label="Navegação do livro">
        <Link href="/">Catálogo</Link>
        <ChevronRight size={13} aria-hidden="true" />
        {book.categories?.[0]
          ? <Link href={'/catalogo?categoryId=' + book.categories[0].id}>{book.categories[0].name}</Link>
          : <span>{book.category}</span>}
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
          <div className="detail-byline">
            <span className="detail-author">
              por <span>{book.authors?.length ? book.authors.map(({ id, name }, index) => (
                <Fragment key={id}>
                  {index > 0 ? ', ' : ''}
                  <Link href={'/catalogo?authorId=' + id}>{name}</Link>
                </Fragment>
              )) : book.author}</span>
            </span>
            {score === null ? (
              <span className="detail-rating-empty">Sem avaliações</span>
            ) : (
              <a
                className="detail-rating"
                href="#reviews-title"
                aria-label={`Nota média ${score} de 5. Ver avaliações dos leitores`}
              >
                <Star size={14} fill="currentColor" aria-hidden="true" />
                <span>{score} / 5</span>
              </a>
            )}
          </div>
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
        <BookReviews key={book.id} bookId={book.id} owned={owned} />
      </div>
    </main>
  )
}
