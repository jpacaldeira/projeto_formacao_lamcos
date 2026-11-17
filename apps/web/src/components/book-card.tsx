'use client'

import Link from 'next/link'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { Book } from '@/lib/books'
import { money } from '@/lib/utils'
import { BookCover } from './book-cover'
import { Button } from './ui/button'

type Phase = 'closed' | 'open' | 'closing'

export function BookCard({ book, quickView = false }: { book: Book; quickView?: boolean }) {
  const [phase, setPhase] = useState<Phase>('closed')
  const currentPhase = useRef<Phase>('closed')
  const open = phase !== 'closed'
  const closing = phase === 'closing'
  const card = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLAnchorElement>(null)
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const skipFocus = useRef(false)
  const priceId = useId()

  function changePhase(next: Phase) {
    currentPhase.current = next
    setPhase(next)
  }
  function cancelClose() {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  function hasFocus() {
    return (
      card.current?.contains(document.activeElement) ||
      panel.current?.contains(document.activeElement)
    )
  }
  function pointerInside() {
    const point = pointer.current
    if (!point || !card.current) return false
    if (document.elementFromPoint(point.x, point.y)?.closest('.site-header')) return false
    const bounds = card.current.parentElement!.getBoundingClientRect()
    return [card.current, panel.current].some((element) => {
      if (!element) return false
      const rect = element.getBoundingClientRect()
      return (
        point.x >= Math.max(rect.left, bounds.left) &&
        point.x <= Math.min(rect.right, bounds.right) &&
        point.y >= Math.max(0, rect.top) &&
        point.y <= Math.min(innerHeight, rect.bottom)
      )
    })
  }
  function retain() {
    cancelClose()
    if (exitTimer.current) clearTimeout(exitTimer.current)
    changePhase('open')
  }
  function dismiss(immediate = false) {
    cancelClose()
    if (currentPhase.current === 'closed') return
    if (currentPhase.current === 'closing' && !immediate) return
    if (exitTimer.current) clearTimeout(exitTimer.current)
    if (panel.current?.contains(document.activeElement)) {
      skipFocus.current = true
      main.current?.focus({ preventScroll: true })
    }
    if (immediate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      changePhase('closed')
      return
    }
    changePhase('closing')
    exitTimer.current = setTimeout(() => changePhase('closed'), 180)
  }
  function show(fromFocus = false) {
    cancelClose()
    if (!quickView) return
    // Keep the selected preview while scrolling; don't open books passing under a still pointer.
    if (currentPhase.current !== 'open') {
      if (card.current?.dataset.partial === 'true') {
        if (fromFocus)
          card.current.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
        return
      }
      if (!fromFocus && card.current?.closest('[data-scrolling="true"]')) return
    }
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      if (fromFocus) pointer.current = null
      document.dispatchEvent(new CustomEvent('orelha:book-preview', { detail: priceId }))
      retain()
    }
  }
  function closeLater() {
    if (currentPhase.current !== 'open' || hasFocus() || timer.current) return
    timer.current = setTimeout(() => {
      timer.current = null
      if (!hasFocus() && !pointerInside()) dismiss()
    }, 80)
  }
  useEffect(
    () => () => {
      cancelClose()
      if (exitTimer.current) clearTimeout(exitTimer.current)
    },
    [],
  )
  useEffect(() => {
    function selectPreview(event: Event) {
      const selected = (event as CustomEvent<string | null>).detail
      if (selected === null) dismiss(true)
      else if (selected !== priceId) dismiss()
    }
    document.addEventListener('orelha:book-preview', selectPreview)
    return () => document.removeEventListener('orelha:book-preview', selectPreview)
  }, [priceId])
  useLayoutEffect(() => {
    if (!open) return
    function measure() {
      if (card.current && panel.current)
        panel.current.style.paddingTop = `${card.current.offsetHeight + 20}px`
    }
    function scroll() {
      if (currentPhase.current !== 'open') return
      if (hasFocus() || pointerInside()) cancelClose()
      else closeLater()
    }
    function move(event: PointerEvent) {
      if (event.pointerType === 'mouse') pointer.current = { x: event.clientX, y: event.clientY }
    }
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') dismiss(true)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(card.current!)
    measure()
    window.addEventListener('scroll', scroll, { capture: true, passive: true })
    window.addEventListener('resize', measure)
    document.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('keydown', key)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', scroll, true)
      window.removeEventListener('resize', measure)
      document.removeEventListener('pointermove', move)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  return (
    <>
      <article
        className="book-card"
        data-book-id={book.id}
        data-quick-view={quickView || undefined}
        data-open={open || undefined}
        data-closing={closing || undefined}
        ref={card}
        onPointerEnter={(event) => {
          pointer.current = { x: event.clientX, y: event.clientY }
          if (event.pointerType !== 'touch') show()
        }}
        onPointerMove={(event) => {
          pointer.current = { x: event.clientX, y: event.clientY }
          if ((!open || closing) && event.pointerType === 'mouse') show()
        }}
        onPointerLeave={closeLater}
        onFocusCapture={() => {
          if (skipFocus.current) {
            skipFocus.current = false
            return
          }
          show(true)
        }}
        onBlurCapture={(event) => {
          if (
            !card.current?.contains(event.relatedTarget) &&
            !panel.current?.contains(event.relatedTarget)
          )
            closeLater()
        }}
      >
        <Link
          className="book-main"
          href={'/livros/' + book.id}
          aria-label={`Ver detalhes de ${book.title}`}
          aria-describedby={priceId}
          ref={main}
        >
          <BookCover book={book} />
          <h3>{book.title}</h3>
          <p>{book.author}</p>
        </Link>
        <div className="book-reveal">
          <span className="book-price" id={priceId}>
            {money(book.price)}
          </span>
          <Button asChild>
            <Link href={'/livros/' + book.id}>Ver os detalhes</Link>
          </Button>
        </div>
        {open && (
          <div
            className="book-quick-view"
            data-testid="book-quick-view"
            data-book-id={book.id}
            data-closing={closing || undefined}
            inert={closing || undefined}
            ref={panel}
            onPointerEnter={(event) => {
              pointer.current = { x: event.clientX, y: event.clientY }
              show()
            }}
            onPointerLeave={closeLater}
            onFocusCapture={() => show(true)}
            onBlurCapture={(event) => {
              if (
                !card.current?.contains(event.relatedTarget) &&
                !panel.current?.contains(event.relatedTarget)
              )
                closeLater()
            }}
          >
            <div className="book-quick-actions">
              <span className="book-price">{money(book.price)}</span>
              <Button asChild>
                <Link href={'/livros/' + book.id}>Ver os detalhes</Link>
              </Button>
            </div>
          </div>
        )}
      </article>
    </>
  )
}
