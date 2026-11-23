'use client'
import Link from 'next/link'
import { useLayoutEffect, useMemo, useState, type CSSProperties } from 'react'
import { ArrowDown } from 'lucide-react'
import { useStore } from './store-provider'
import { BookCover } from './book-cover'
import { featuredBooks } from '@/lib/featured-books'

let memorySeed: number | undefined
function visitSeed() {
  // The intro can remount during client navigation within the same document.
  if (memorySeed !== undefined) return memorySeed
  try {
    const navigation = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined
    const stored =
      navigation?.type === 'reload' ? null : sessionStorage.getItem('orelha.home.selection.v1')
    const savedSeed = Number(stored)
    if (
      stored !== null &&
      Number.isInteger(savedSeed) &&
      savedSeed >= 0 &&
      savedSeed <= 0xffffffff
    )
      return (memorySeed = savedSeed)
    memorySeed = crypto.getRandomValues(new Uint32Array(1))[0]
    sessionStorage.setItem('orelha.home.selection.v1', String(memorySeed))
  } catch {
    memorySeed ??= Math.floor(Math.random() * 0x100000000)
  }
  return memorySeed
}
const slots: Record<number, number[]> = {
  0: [],
  1: [2],
  2: [1, 3],
  3: [1, 2, 3],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
}
export function HomeIntro() {
  const { books } = useStore()
  const [seed, setSeed] = useState(0)
  useLayoutEffect(() => {
    setSeed(visitSeed())
  }, [])
  const selected = useMemo(() => featuredBooks(books, seed), [books, seed])
  return (
    <section className="home-intro" aria-labelledby="home-title">
      <h1 id="home-title">
        Só mais <em>um capítulo.</em>
      </h1>
      <div
        className="home-book-spread"
        aria-label="Algumas histórias para descobrir"
        data-count={selected.length}
      >
        {selected.map((book, index) => {
          const slot = slots[selected.length][index]
          return (
            <Link
              key={book.id}
              href={'/livros/' + book.id}
              className={'home-book home-book-' + slot}
              aria-label={'Conhecer ' + book.title}
              style={
                {
                  '--fan-shift': `${(2 - slot) * 20}px`,
                  '--fan-delay': `${Math.abs(slot - 2) * 55}ms`,
                } as CSSProperties
              }
            >
              <span className="home-book-motion">
                <BookCover book={book} />
              </span>
            </Link>
          )
        })}
      </div>
      <a className="home-discover" href="#catalogo">
        Encontre sua próxima leitura
        <ArrowDown size={19} aria-hidden="true" />
      </a>
    </section>
  )
}
