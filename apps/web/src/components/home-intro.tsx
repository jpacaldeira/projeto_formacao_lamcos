'use client'
import Link from 'next/link'
import { ArrowDown } from 'lucide-react'
import { useStore } from './store-provider'
import { BookCover } from './book-cover'

export function HomeIntro() {
  const { books } = useStore()
  return (
    <section className="home-intro" aria-labelledby="home-title">
      <h1 id="home-title">
        Só mais <em>um capítulo.</em>
      </h1>
      <div className="home-book-spread" aria-label="Algumas histórias para descobrir">
        {books.slice(0, 5).map((book, index) => {
          const id = book.id
          return (
            <Link
              key={id}
              href={'/livros/' + id}
              className={'home-book home-book-' + index}
              aria-label={'Conhecer ' + book.title}
            >
              <BookCover book={book} />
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
