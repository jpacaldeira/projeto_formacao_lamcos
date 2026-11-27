'use client'
import Link from 'next/link'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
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

type MouseDrag = {
  pointerId: number
  startX: number
  startScroll: number
  minScroll: number
  maxScroll: number
}

function scrollPosition(track: HTMLDivElement, book: HTMLElement) {
  return book.offsetLeft + (book.offsetWidth - track.clientWidth) / 2
}

function centerBook(track: HTMLDivElement, index: number) {
  const book = track.querySelector<HTMLElement>(`[data-mobile-index="${index}"]:not([data-wrap])`)
  if (book) track.scrollTo({ left: scrollPosition(track, book), behavior: 'instant' })
}

function MobileWrapBooks({ selected, side }: { selected: readonly Book[]; side: 'before' | 'after' }) {
  if (selected.length < 2) return null
  const start = side === 'before' ? selected.length - 2 : 0
  const seam = side === 'before' ? 1 : 0
  return [start, start + 1].map((index, position) => {
    const book = selected[index]
    return (
      <Link
        key={book.id}
        href={'/livros/' + book.id}
        className="home-book home-book-wrap"
        aria-hidden="true"
        tabIndex={-1}
        data-wrap={position === seam ? 'seam' : 'buffer'}
        data-mobile-index={index}
        data-mobile-position={side}
      >
        <span className="home-book-travel"><BookCover book={book} /></span>
      </Link>
    )
  })
}

export function HomeIntro({ selected }: { selected: readonly Book[] }) {
  const spread = useRef<HTMLDivElement>(null)
  const hoverTimer = useRef<number | undefined>(undefined)
  const scrollEndTimer = useRef<number | undefined>(undefined)
  const mouseDrag = useRef<MouseDrag | undefined>(undefined)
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

  const updateMobileBooks = useCallback((
    track: HTMLDivElement,
    phase: 'scroll' | 'settled' | 'release' = 'scroll',
  ) => {
    if (!window.matchMedia(mobileViewport).matches) return
    const books = Array.from(track.querySelectorAll<HTMLElement>('[data-mobile-index]'), (book) => ({
      book,
      offset: book.offsetLeft + book.offsetWidth / 2,
    }))
    if (!books.length) return

    const spacing = books.length > 1 ? books[1].offset - books[0].offset : books[0].book.offsetWidth
    if (spacing <= 0) return

    const halfWidth = track.clientWidth / 2
    let center = track.scrollLeft + halfWidth
    const closest = books.reduce((nearest, entry) =>
      Math.abs(entry.offset - center) < Math.abs(nearest.offset - center) ? entry : nearest,
    )
    const index = Number(closest.book.dataset.mobileIndex)
    if (phase === 'release' && Math.abs(closest.offset - center) > 2) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      track.scrollTo({
        left: closest.offset - halfWidth,
        behavior: reducedMotion ? 'instant' : 'smooth',
      })
      center = track.scrollLeft + halfWidth
    }
    if (phase !== 'scroll' && !track.hasAttribute('data-dragging') &&
        closest.book.hasAttribute('data-wrap') && Math.abs(closest.offset - center) <= 2) {
      // The repeated cover is aligned. Jump to the matching position with the same neighbors.
      centerBook(track, index)
      center = track.scrollLeft + halfWidth
    }

    for (const { book, offset } of books) {
      const progress = Math.max(-1, Math.min(1, (offset - center) / spacing))
      const distance = Math.abs(progress)
      // Ease into the upright position without adding a delay to the drag.
      const depth = distance * distance * (3 - 2 * distance)
      const tilt = Math.sign(progress) * depth
      book.style.setProperty('--mobile-cover-tilt', tilt.toFixed(3))
      book.style.setProperty('--mobile-cover-depth', depth.toFixed(3))
      book.style.setProperty('--mobile-cover-layer', String(Math.round((1 - depth) * 100)))
    }
    setMobileIndex(index)
  }, [])

  useLayoutEffect(() => {
    const viewport = window.matchMedia(mobileViewport)
    function centerInitialBook() {
      const track = spread.current
      if (!viewport.matches || !track) return
      centerBook(track, initialMobileIndex)
      updateMobileBooks(track)
    }
    centerInitialBook()
    viewport.addEventListener('change', centerInitialBook)
    return () => {
      window.clearTimeout(scrollEndTimer.current)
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

  function selectMobileBook(index: number) {
    const track = spread.current
    if (!track) return
    const selector = `[data-mobile-index="${index}"]`
    const original = track.querySelector<HTMLElement>(selector + ':not([data-wrap])')
    if (!original) return

    const current = track.scrollLeft
    const originalPosition = scrollPosition(track, original)
    const duplicate = track.querySelector<HTMLElement>(selector + "[data-wrap='seam']")
    const duplicatePosition = duplicate ? scrollPosition(track, duplicate) : originalPosition
    const nearest = Math.abs(current - duplicatePosition) < Math.abs(current - originalPosition)
      ? duplicatePosition
      : originalPosition
    const distance = Math.abs(current - nearest)
    const step = original.offsetWidth + Number.parseFloat(getComputedStyle(track).columnGap)
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const animate = !reducedMotion && distance > 2 && distance <= step + 2

    track.scrollTo({ left: animate ? nearest : originalPosition, behavior: animate ? 'smooth' : 'instant' })
    updateMobileBooks(track, animate ? 'scroll' : 'settled')
  }

  function beginMouseDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || event.button !== 0 ||
        !window.matchMedia(mobileViewport).matches) return

    const track = event.currentTarget
    const [first, last] = track.querySelectorAll<HTMLElement>("[data-wrap='seam']")
    if (!first || !last) return
    mouseDrag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScroll: track.scrollLeft,
      minScroll: scrollPosition(track, first),
      maxScroll: scrollPosition(track, last),
    }
  }

  function moveMouseDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = mouseDrag.current
    if (!drag || drag.pointerId !== event.pointerId) return

    const track = event.currentTarget
    const distance = drag.startX - event.clientX
    if (!track.hasPointerCapture(event.pointerId)) {
      if (Math.abs(distance) < 6) return
      track.setPointerCapture(event.pointerId)
      track.setAttribute('data-dragging', '')
    }
    const left = Math.max(drag.minScroll, Math.min(drag.maxScroll, drag.startScroll + distance))
    track.scrollTo({ left, behavior: 'instant' })
  }

  function endMouseDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (mouseDrag.current?.pointerId !== event.pointerId) return
    mouseDrag.current = undefined
    const track = event.currentTarget
    if (!track.hasAttribute('data-dragging')) return
    track.removeAttribute('data-dragging')
    updateMobileBooks(track, 'release')
  }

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
        onScroll={(event) => {
          const track = event.currentTarget
          updateMobileBooks(track)
          if ('onscrollend' in track) return
          window.clearTimeout(scrollEndTimer.current)
          scrollEndTimer.current = window.setTimeout(() => updateMobileBooks(track, 'settled'), 100)
        }}
        onScrollEnd={(event) => updateMobileBooks(event.currentTarget, 'settled')}
        onPointerDown={beginMouseDrag}
        onPointerMove={moveMouseDrag}
        onPointerUp={endMouseDrag}
        onPointerCancel={endMouseDrag}
        onLostPointerCapture={endMouseDrag}
        onDragStart={(event) => {
          if (mouseDrag.current) event.preventDefault()
        }}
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
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) mouseDrag.current = undefined
          escaped.current = false
          cancelPendingPreview()
          if (!event.currentTarget.querySelector(':focus-visible')) closePreview()
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) closePreview()
        }}
      >
        <MobileWrapBooks selected={selected} side="before" />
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
              data-mobile-index={index}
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
        <MobileWrapBooks selected={selected} side="after" />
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
                  onClick={() => selectMobileBook(index)}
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
