'use client'

import Link from 'next/link'
import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  Download,
  FileUp,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import { bookById, samplePages, type Book } from '@/lib/books'
import { normalize } from '@/lib/utils'
import { useStore } from './store-provider'
import { BookCover } from './book-cover'
import { Input } from './ui/input'
import { Button } from './ui/button'

const filters = [
  ['all', 'Todos'],
  ['unread', 'Não iniciados'],
  ['reading', 'Em leitura'],
  ['finished', 'Concluídos'],
] as const

export function Library() {
  const { state } = useStore()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<string>('all')
  const [sort, setSort] = useState('recent')
  const ownedBooks = state.owned.map((id) => bookById(id)).filter((book): book is Book => !!book)
  const list = ownedBooks
    .filter((book) => normalize(book.title + ' ' + book.author).includes(normalize(query)))
    .filter((book) => {
      const progress = state.progress[book.id]?.percentage ?? 0
      return (
        filter === 'all' ||
        (filter === 'unread' && progress === 0) ||
        (filter === 'reading' && progress > 0 && progress < 100) ||
        (filter === 'finished' && progress === 100)
      )
    })
    .sort((a, b) =>
      sort === 'title'
        ? a.title.localeCompare(b.title, 'pt-BR')
        : (state.progress[b.id]?.updatedAt ?? 0) - (state.progress[a.id]?.updatedAt ?? 0),
    )
  const filtered = !!query.trim() || filter !== 'all'

  function clearFilters() {
    setQuery('')
    setFilter('all')
  }

  return (
    <main className="page library-page restored-library" id="main">
      <div className="library-heading">
        <h1>
          Meus livros{' '}
          <small>
            {ownedBooks.length} {ownedBooks.length === 1 ? 'livro' : 'livros'}
          </small>
        </h1>
        <div className="library-local-search">
          <Search size={16} aria-hidden="true" />
          <label className="sr-only" htmlFor="library-search">
            Buscar nos meus livros
          </label>
          <Input
            id="library-search"
            type="search"
            placeholder="Buscar nos meus livros"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              type="button"
              className="library-clear"
              aria-label="Limpar busca"
              onClick={() => setQuery('')}
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>
      <div className="library-tools">
        <div className="filter-tabs" role="group" aria-label="Estado da leitura">
          {filters.map(([id, label]) => (
            <button
              type="button"
              key={id}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="sort-control">
          Ordenar por
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="recent">Leitura recente</option>
            <option value="title">Título: A–Z</option>
          </select>
        </label>
      </div>
      <p className={filtered ? 'library-result-note' : 'sr-only'} role="status" aria-live="polite">
        {list.length} {list.length === 1 ? 'livro encontrado' : 'livros encontrados'}
        {query.trim() ? ` para “${query.trim()}”` : ''}.
      </p>
      {!list.length ? (
        <div className="empty-state library-empty">
          {ownedBooks.length ? <Search size={32} /> : <BookOpen size={34} />}
          <h2>
            {ownedBooks.length
              ? query.trim()
                ? 'Nenhum livro encontrado.'
                : 'Nenhum livro nesta seção.'
              : 'Sua biblioteca está começando.'}
          </h2>
          <p>
            {ownedBooks.length
              ? query.trim()
                ? 'Experimente outro título ou nome de autor.'
                : 'Seus livros aparecem aqui conforme você avança na leitura.'
              : 'Encontre sua próxima leitura no catálogo. Os livros adicionados à coleção aparecem aqui.'}
          </p>
          {ownedBooks.length ? (
            <Button variant="outline" onClick={clearFilters}>
              Ver todos os livros
            </Button>
          ) : (
            <Button asChild variant="outline">
              <Link href="/">Explorar catálogo</Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="library-grid">
          {list.map((book) => {
            const percentage = state.progress[book.id]?.percentage ?? 0
            const finished = percentage === 100
            return (
              <article className="library-book" key={book.id}>
                <Link
                  className="library-cover-link"
                  href={'/biblioteca/' + book.id}
                  aria-label={`Ver meu livro: ${book.title}`}
                >
                  <BookCover book={book} />
                  <span className="library-cover-action" aria-hidden="true">
                    <span>
                      <BookOpen size={14} />
                      Ver meu livro
                    </span>
                  </span>
                </Link>
                <h2 title={book.title}>
                  <Link href={'/biblioteca/' + book.id}>{book.title}</Link>
                </h2>
                <p className="library-book-author">{book.author}</p>
                <div
                  className={'reading-progress' + (percentage === 0 ? ' is-unread' : '')}
                  role="progressbar"
                  aria-label={`Progresso de ${book.title}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percentage}
                >
                  <span style={{ width: percentage + '%' }} />
                </div>
                <div className="library-progress-label">
                  <span className={finished ? 'is-finished' : ''}>
                    {finished && <Check size={12} aria-hidden="true" />}
                    {finished ? 'Concluído' : percentage ? 'Em leitura' : 'Não iniciado'}
                  </span>
                  {percentage > 0 && <span>{percentage}%</span>}
                </div>
              </article>
            )
          })}
        </div>
      )}
      <div className="library-local-file">
        <FileUp size={18} aria-hidden="true" />
        <p>
          Um livro no seu dispositivo?{' '}
          <Link href="/ler/local">
            Abrir EPUB ou PDF <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        </p>
      </div>
    </main>
  )
}

export function OwnedBook({ book }: { book: Book }) {
  const { state, setState, notify } = useStore()
  const saved = state.reviews[book.id]
  const [rating, setRating] = useState(saved?.rating ?? 0)
  const [comment, setComment] = useState(saved?.comment ?? '')
  const [error, setError] = useState('')
  const percentage = state.progress[book.id]?.percentage ?? 0
  const position = state.progress[book.id]?.page ?? 0
  const owned = state.owned.includes(book.id)
  useEffect(() => {
    setRating(saved?.rating ?? 0)
    setComment(saved?.comment ?? '')
  }, [book.id, saved?.rating, saved?.comment])
  if (!owned)
    return (
      <main className="page empty-state restored-owned" id="main">
        <BookOpen size={34} />
        <h1>Este livro ainda não está na sua biblioteca</h1>
        <Button asChild>
          <Link href={'/livros/' + book.id}>Ver no catálogo</Link>
        </Button>
      </main>
    )

  function review(event: FormEvent) {
    event.preventDefault()
    if (!rating) {
      setError('Escolha uma nota de 1 a 5 estrelas.')
      return
    }
    setState((current) => ({
      ...current,
      reviews: { ...current.reviews, [book.id]: { rating, comment: comment.trim() } },
    }))
    setError('')
    notify('Sua avaliação foi salva neste navegador.')
  }

  function download() {
    const text = `${book.title}\n${book.author}\n\nAMOSTRA DEMONSTRATIVA — conteúdo fictício, não é a edição integral.\n\n${samplePages[0]}`
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `orelha-amostra-${book.id}.txt`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    notify('Amostra demonstrativa em texto baixada.')
  }

  return (
    <main className="page owned-book-page restored-owned" id="main">
      <Link className="owned-back" href="/biblioteca">
        <ArrowLeft size={16} />
        Meus livros
      </Link>
      <div className="owned-top">
        <div className="owned-cover">
          <BookCover book={book} />
        </div>
        <section className="owned-copy" aria-label="Seu livro">
          <h1>{book.title}</h1>
          <p className="owned-author">{book.author}</p>
          <p className="owned-synopsis">{book.synopsis}</p>
          <div className="owned-reading-summary">
            <div
              className="reading-progress"
              role="progressbar"
              aria-label="Seu progresso no livro"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percentage}
            >
              <span style={{ width: percentage + '%' }} />
            </div>
            <p className="owned-position">
              <span>
                {percentage === 100
                  ? 'Leitura concluída'
                  : percentage
                    ? `Amostra · página ${position + 1} de ${samplePages.length}`
                    : 'Pronto para começar'}
              </span>
              <span>{percentage}%</span>
            </p>
          </div>
          <div className="owned-actions">
            <Button asChild>
              <Link href={'/ler/' + book.id + (percentage === 100 ? '?reiniciar=1' : '')}>
                <BookOpen size={17} />
                {percentage === 100
                  ? 'Ler novamente'
                  : percentage
                    ? 'Continuar leitura'
                    : 'Começar leitura'}
              </Link>
            </Button>
            <Button variant="outline" onClick={download}>
              <Download size={16} />
              Baixar amostra (.txt)
            </Button>
            <Button asChild variant="outline">
              <a href="#sua-avaliacao">
                <Star size={16} />
                Avaliar
              </a>
            </Button>
          </div>
          <p className="owned-sample-note">
            A leitura e o download usam uma amostra com texto fictício. A edição integral ainda não
            está disponível aqui.
          </p>
        </section>
      </div>
      <dl className="owned-facts" aria-label="Sobre esta edição">
        <div>
          <dt>Formato da edição</dt>
          <dd>{book.format}</dd>
        </div>
        <div>
          <dt>Idioma</dt>
          <dd>Português</dd>
        </div>
        <div>
          <dt>Páginas da edição</dt>
          <dd>{book.pages}</dd>
        </div>
        <div>
          <dt>Publicação</dt>
          <dd>{book.year}</dd>
        </div>
      </dl>
      <section id="avaliacao" className="owned-review" aria-labelledby="sua-avaliacao">
        <h2 id="sua-avaliacao" tabIndex={-1}>
          Sua avaliação
        </h2>
        <p>Conte o que achou desta leitura.</p>
        <form onSubmit={review}>
          <fieldset className="rating-field" aria-describedby={error ? 'review-error' : undefined}>
            <legend className="sr-only">Nota de 1 a 5 estrelas</legend>
            <div>
              {[1, 2, 3, 4, 5].map((number) => (
                <Button
                  key={number}
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={number <= rating ? 'is-filled' : ''}
                  aria-label={`${number} ${number === 1 ? 'estrela' : 'estrelas'}`}
                  aria-pressed={rating === number}
                  onClick={() => {
                    setRating(number)
                    setError('')
                  }}
                >
                  <Star size={22} fill={number <= rating ? 'currentColor' : 'none'} />
                </Button>
              ))}
              <span className="owned-rating-label" aria-live="polite">
                {rating ? `${rating} de 5` : 'Escolha sua nota'}
              </span>
            </div>
          </fieldset>
          <label className="field" htmlFor="owned-comment">
            Comentário <span className="owned-optional">(opcional)</span>
          </label>
          <textarea
            id="owned-comment"
            value={comment}
            maxLength={1000}
            rows={4}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Como foi essa leitura para você?"
          />
          {error && (
            <p className="error-message" id="review-error" role="alert">
              {error}
            </p>
          )}
          <div className="owned-review-actions">
            <Button type="submit" variant="outline">
              Salvar avaliação
            </Button>
            {saved && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  setState((current) => {
                    const reviews = { ...current.reviews }
                    delete reviews[book.id]
                    return { ...current, reviews }
                  })
                  setRating(0)
                  setComment('')
                  setError('')
                  notify('Avaliação removida.')
                }}
              >
                <Trash2 size={15} />
                Remover avaliação
              </Button>
            )}
          </div>
        </form>
      </section>
    </main>
  )
}
