'use client'
import Link from 'next/link'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowDown, ArrowRight } from 'lucide-react'
import type { Book } from '@/lib/books'
import { money } from '@/lib/utils'
import { BookCover } from './book-cover'

const slots: Record<number, number[]> = {
  0: [],
  1: [2],
  2: [1, 3],
  3: [1, 2, 3],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
}
const previewViewport = '(min-width: 880px) and (min-height: 500px) and (hover: hover) and (pointer: fine)'
const mobileViewport = '(max-width: 760px), (hover: none) and (pointer: coarse)'
const returnDelayThreshold = 180

type Preview = {
  bookId: number
  side: 'left' | 'right'
  phase: 'pending' | 'open' | 'returning' | 'interrupted'
  openedAt: number
  markerStart: number
  markerEnd: number
  x: number
  y: number
  scale: number
}

function centerBook(track: HTMLDivElement, index: number, behavior: ScrollBehavior) {
  const book = track.children[index] as HTMLElement | undefined
  if (!book) return
  track.scrollTo({ left: book.offsetLeft + (book.offsetWidth - track.clientWidth) / 2, behavior })
}

export function HomeIntro({ selected }: { selected: readonly Book[] }) {
  const spread = useRef<HTMLDivElement>(null)
  const hoverTimer = useRef<number | undefined>(undefined)
  const mobileSelectionTimer = useRef<number | undefined>(undefined)
  const escaped = useRef(false)
  const [preview, setPreview] = useState<Preview>()
  const initialMobileIndex = Math.floor(selected.length / 2)
  const [mobileIndex, setMobileIndex] = useState(initialMobileIndex)
  const mobileBook = selected[mobileIndex] ?? selected[initialMobileIndex]
  const featured = selected.find((book) => book.id === preview?.bookId)
  const previewOpen = Boolean(featured && preview?.phase === 'open')
  const previewPending = Boolean(featured && preview?.phase === 'pending')
  const previewActive = previewOpen || previewPending

  function cancelPendingPreview() {
    window.clearTimeout(hoverTimer.current)
    setPreview((current) => current?.phase === 'pending' ? { ...current, phase: 'interrupted' } : current)
  }

  const closePreview = useCallback(() => {
    window.clearTimeout(hoverTimer.current)
    const closedAt = performance.now()
    setPreview((current) => {
      if (!current || current.phase === 'returning' || current.phase === 'interrupted') return current
      const settled = current.phase === 'open' && closedAt - current.openedAt >= returnDelayThreshold
      return { ...current, phase: settled ? 'returning' : 'interrupted' }
    })
  }, [])

  const updateMobileBooks = useCallback((track: HTMLDivElement, immediate = false) => {
    const books = Array.from(track.querySelectorAll<HTMLElement>('.home-book'))
    if (!books.length) return
    const center = track.scrollLeft + track.clientWidth / 2
    const distances = books.map((book) => book.offsetLeft + book.offsetWidth / 2 - center)
    const spacing = books.length > 1 ? distances[1] - distances[0] : books[0].offsetWidth
    if (spacing <= 0) return

    let closestIndex = 0
    books.forEach((book, index) => {
      const distance = distances[index]
      const progress = Math.max(-1, Math.min(1, distance / spacing))
      book.style.setProperty('--mobile-cover-tilt', progress.toFixed(3))
      book.style.setProperty('--mobile-cover-depth', Math.abs(progress).toFixed(3))
      if (Math.abs(distance) < Math.abs(distances[closestIndex])) closestIndex = index
    })

    window.clearTimeout(mobileSelectionTimer.current)
    if (immediate) setMobileIndex(closestIndex)
    else mobileSelectionTimer.current = window.setTimeout(() => setMobileIndex(closestIndex), 85)
  }, [])

  useLayoutEffect(() => {
    const viewport = window.matchMedia(mobileViewport)
    function centerInitialBook() {
      const track = spread.current
      window.clearTimeout(mobileSelectionTimer.current)
      if (!viewport.matches || !track) return
      centerBook(track, initialMobileIndex, 'instant')
      updateMobileBooks(track, true)
    }
    centerInitialBook()
    viewport.addEventListener('change', centerInitialBook)
    return () => {
      window.clearTimeout(mobileSelectionTimer.current)
      viewport.removeEventListener('change', centerInitialBook)
    }
  }, [initialMobileIndex, selected.length, updateMobileBooks])

  useEffect(() => {
    window.addEventListener('resize', closePreview)
    return () => {
      window.clearTimeout(hoverTimer.current)
      window.removeEventListener('resize', closePreview)
    }
  }, [closePreview])

  useEffect(() => {
    if (!previewActive) return
    function escapePreview(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      escaped.current = true
      closePreview()
    }
    document.addEventListener('keydown', escapePreview)
    return () => document.removeEventListener('keydown', escapePreview)
  }, [previewActive, closePreview])

  function showPreview(bookId: number, slot: number, link: HTMLAnchorElement, viaPointer = false) {
    const stage = spread.current
    if (!stage || !link.isConnected || !window.matchMedia(previewViewport).matches) return
    const width = link.offsetWidth
    const height = link.offsetHeight
    if (!width || !height) return
    const scale = Math.min(1.24, (stage.clientHeight - 18) / height, stage.clientWidth * 0.29 / width)
    const originY = Number.parseFloat(getComputedStyle(link).transformOrigin.split(' ')[1])
    const side = slot < 2 ? 'left' : 'right'
    const markerEnd = stage.clientWidth * (side === 'left' ? 0.18 : 0.82)
    const bounds = link.getBoundingClientRect()
    const next: Preview = {
      bookId,
      side,
      phase: viaPointer ? 'pending' : 'open',
      openedAt: performance.now(),
      markerStart: bounds.left + bounds.width / 2 - stage.getBoundingClientRect().left,
      markerEnd,
      x: markerEnd - (link.offsetLeft + width / 2),
      y: stage.clientHeight / 2 - (link.offsetTop + originY + (height / 2 - originY) * scale),
      scale,
    }
    window.clearTimeout(hoverTimer.current)
    setPreview(next)
    if (viaPointer) {
      hoverTimer.current = window.setTimeout(() => {
        const openedAt = performance.now()
        setPreview((current) => current === next ? { ...next, phase: 'open', openedAt } : current)
      }, 200)
    }
  }

  return (
    <section className="home-intro" aria-labelledby="home-title">
      <h1 id="home-title">
        Só mais <em>um capítulo.</em>
      </h1>
      <div
        ref={spread}
        className="home-book-spread"
        role="group"
        aria-label="Algumas histórias para descobrir"
        onScroll={(event) => updateMobileBooks(event.currentTarget)}
        data-count={selected.length}
        data-preview={previewOpen || undefined}
        data-preview-pending={previewPending || undefined}
        data-preview-side={featured ? preview?.side : undefined}
        data-returning={Boolean(featured && preview?.phase === 'returning') || undefined}
        style={preview ? ({
          '--preview-marker-start': `${preview.markerStart}px`,
          '--preview-marker-end': `${preview.markerEnd}px`,
        } as CSSProperties) : undefined}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'mouse') return
          escaped.current = false
          cancelPendingPreview()
          if (!event.currentTarget.querySelector(':focus-visible')) closePreview()
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) closePreview()
        }}
      >
        {selected.map((book, index) => {
          const slot = slots[selected.length][index]
          const movement = preview?.bookId === book.id ? preview : undefined
          return (
            <Link
              key={book.id}
              href={'/livros/' + book.id}
              className={'home-book home-book-' + slot}
              aria-label={'Conhecer ' + book.title}
              aria-describedby={movement?.phase === 'open' ? 'home-preview-synopsis' : undefined}
              data-mobile-position={index === mobileIndex ? 'center' : index < mobileIndex ? 'before' : 'after'}
              data-featured={movement?.phase === 'open' || undefined}
              data-returning={movement?.phase === 'returning' || undefined}
              onPointerEnter={(event) => {
                if (event.pointerType !== 'mouse' || previewOpen || escaped.current) return
                showPreview(book.id, slot, event.currentTarget, true)
              }}
              onPointerLeave={cancelPendingPreview}
              onFocus={(event) => {
                if (!event.currentTarget.matches(':focus-visible')) return
                showPreview(book.id, slot, event.currentTarget)
              }}
              style={
                {
                  '--fan-shift': `${(2 - slot) * 20}px`,
                  '--fan-delay': `${Math.abs(slot - 2) * 55}ms`,
                  ...(movement && {
                    '--preview-x': `${movement.x}px`,
                    '--preview-y': `${movement.y}px`,
                    '--preview-scale': movement.scale,
                  }),
                } as CSSProperties
              }
            >
              <span className="home-book-travel">
                <span className="home-book-motion">
                  <BookCover book={book} />
                </span>
              </span>
            </Link>
          )
        })}
        {featured && (
          <div className="home-quick-preview" inert={!previewOpen} aria-hidden={!previewOpen}>
            <div className="home-preview-copy" key={featured.id}>
              <h2>{featured.title}</h2>
              <p className="home-preview-author">{featured.author} <span>· {featured.format}</span></p>
              <p className="home-preview-synopsis" id="home-preview-synopsis">{featured.synopsis}</p>
              <div className="home-preview-actions">
                <strong>{money(featured.price)}</strong>
                <Link href={'/livros/' + featured.id} className="home-preview-link" tabIndex={-1}>
                  Ver detalhes <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
      {mobileBook && (
        <div className="home-mobile-preview">
          {selected.length > 1 && (
            <div className="home-mobile-controls" role="group" aria-label="Escolher um livro em destaque">
              <span
                className="home-mobile-indicator"
                style={{ '--active-book-index': mobileIndex } as CSSProperties}
                aria-hidden="true"
              />
              {selected.map((book, index) => (
                <button
                  key={book.id}
                  type="button"
                  aria-label={'Destacar ' + book.title}
                  aria-pressed={index === mobileIndex}
                  onClick={() => {
                    if (!spread.current) return
                    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
                    centerBook(spread.current, index, reducedMotion ? 'instant' : 'smooth')
                  }}
                />
              ))}
            </div>
          )}
          <div className="home-mobile-details" role="status">
            <p className="home-mobile-title">{mobileBook.title}</p>
            <p className="home-mobile-byline">
              <span>{mobileBook.author}</span>
              <strong>{money(mobileBook.price)}</strong>
            </p>
          </div>
        </div>
      )}
      <a className="home-discover" href="#catalogo">
        Encontre sua próxima leitura
        <ArrowDown size={19} aria-hidden="true" />
      </a>
    </section>
  )
}
