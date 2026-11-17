import Link from 'next/link'
import { ArrowDown } from 'lucide-react'
import { bookById } from '@/lib/books'
import { BookCover } from './book-cover'

export function HomeIntro() {
  return (
    <section className="home-intro" aria-labelledby="home-title">
      <h1 id="home-title">
        Só mais <em>um capítulo.</em>
      </h1>
      <div className="home-book-spread" aria-label="Algumas histórias para descobrir">
        {[8, 2, 1, 7, 9].map((id, index) => {
          const book = bookById(id)!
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
