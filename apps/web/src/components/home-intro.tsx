'use client'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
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

type Preview = {
  bookId: number
  open: boolean
  x: number
  y: number
  scale: number
}

export function HomeIntro({ selected }: { selected: readonly Book[] }) {
  const spread = useRef<HTMLDivElement>(null)
  const hoverTimer = useRef<number | undefined>(undefined)
  const escaped = useRef(false)
  const [preview, setPreview] = useState<Preview>()
  const featured = selected.find((book) => book.id === preview?.bookId)
  const previewOpen = Boolean(featured && preview?.open)

  const closePreview = useCallback(() => {
    window.clearTimeout(hoverTimer.current)
    setPreview((current) => current?.open ? { ...current, open: false } : current)
  }, [])

  useEffect(() => {
    window.addEventListener('resize', closePreview)
    return () => {
      window.clearTimeout(hoverTimer.current)
      window.removeEventListener('resize', closePreview)
    }
  }, [closePreview])

  useEffect(() => {
    if (!previewOpen) return
    function escapePreview(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      escaped.current = true
      closePreview()
    }
    document.addEventListener('keydown', escapePreview)
    return () => document.removeEventListener('keydown', escapePreview)
  }, [previewOpen, closePreview])

  function showPreview(bookId: number, link: HTMLAnchorElement) {
    const stage = spread.current
    if (!stage || !link.isConnected || !window.matchMedia(previewViewport).matches) return
    const width = link.offsetWidth
    const height = link.offsetHeight
    if (!width || !height) return
    const scale = Math.min(1.24, (stage.clientHeight - 18) / height, stage.clientWidth * 0.29 / width)
    const originY = Number.parseFloat(getComputedStyle(link).transformOrigin.split(' ')[1])
    setPreview({
      bookId,
      open: true,
      x: stage.clientWidth * 0.76 - (link.offsetLeft + width / 2),
      y: stage.clientHeight / 2 - (link.offsetTop + originY + (height / 2 - originY) * scale),
      scale,
    })
  }

  return (
    <section className="home-intro" aria-labelledby="home-title">
      <h1 id="home-title">
        Só mais <em>um capítulo.</em>
      </h1>
      <div
        ref={spread}
        className="home-book-spread"
        aria-label="Algumas histórias para descobrir"
        data-count={selected.length}
        data-preview={previewOpen || undefined}
        data-returning={Boolean(featured && !previewOpen) || undefined}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'mouse') return
          escaped.current = false
          window.clearTimeout(hoverTimer.current)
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
              aria-describedby={movement?.open ? 'home-preview-synopsis' : undefined}
              data-featured={movement?.open || undefined}
              data-returning={Boolean(movement && !movement.open) || undefined}
              onPointerEnter={(event) => {
                if (event.pointerType !== 'mouse' || previewOpen || escaped.current ||
                    !window.matchMedia(previewViewport).matches) return
                const link = event.currentTarget
                window.clearTimeout(hoverTimer.current)
                hoverTimer.current = window.setTimeout(() => showPreview(book.id, link), 200)
              }}
              onPointerLeave={() => window.clearTimeout(hoverTimer.current)}
              onFocus={(event) => {
                if (!event.currentTarget.matches(':focus-visible')) return
                window.clearTimeout(hoverTimer.current)
                showPreview(book.id, event.currentTarget)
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
      <a className="home-discover" href="#catalogo">
        Encontre sua próxima leitura
        <ArrowDown size={19} aria-hidden="true" />
      </a>
    </section>
  )
}
