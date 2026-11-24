'use client'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { ArrowDown } from 'lucide-react'
import type { Book } from '@/lib/books'
import { BookCover } from './book-cover'

const slots: Record<number, number[]> = {
  0: [],
  1: [2],
  2: [1, 3],
  3: [1, 2, 3],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
}
export function HomeIntro({ selected }: { selected: readonly Book[] }) {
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
