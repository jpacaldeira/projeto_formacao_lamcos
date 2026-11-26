'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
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
import type { Book } from '@/lib/books'
import { api, payload } from '@/lib/api-client'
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
  const { state, ready, bookById } = useStore()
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

  if (!ready)
    return <div className="page library-page skeleton" aria-label="Carregando biblioteca" />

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
                  {book.accessSuspended ? <strong>Acesso suspenso</strong> : (
                    <span className={finished ? 'is-finished' : ''}>
                      {finished && <Check size={12} aria-hidden="true" />}
                      {finished ? 'Concluído' : percentage ? 'Em leitura' : 'Não iniciado'}
                    </span>
                  )}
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
  const { state, setState, notify, ready, userId } = useStore()
  const saved = state.reviews[book.id]
  const [rating, setRating] = useState(saved?.rating ?? 0)
  const [comment, setComment] = useState(saved?.comment ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [reviewLoaded, setReviewLoaded] = useState(false)
  const request = useRef<AbortController | null>(null)
  const saveLock = useRef(false)
  const downloadLock = useRef(false)
  const percentage = state.progress[book.id]?.percentage ?? 0
  const owned = state.owned.includes(book.id)
  useEffect(() => {
    setRating(saved?.rating ?? 0)
    setComment(saved?.comment ?? '')
  }, [book.id, saved?.rating, saved?.comment])
  useEffect(() => {
    const controller = new AbortController()
    request.current = controller
    setReviewLoaded(false)
    setSaving(false)
    setDownloading(false)
    setError('')
    if (owned && state.signedIn) {
      void api(`/library/${book.id}/review`, { signal: controller.signal })
        .then((body) => {
          if (controller.signal.aborted) return
          const review = payload<{ id: number; rating: number; comment: string | null } | null>(
            body,
          )
          setState((current) => {
            const reviews = { ...current.reviews }
            if (review)
              reviews[book.id] = {
                id: review.id,
                rating: review.rating,
                comment: review.comment ?? '',
              }
            else delete reviews[book.id]
            return { ...current, reviews }
          })
          setReviewLoaded(true)
        })
        .catch((cause) => {
          if (!controller.signal.aborted)
            setError(
              cause instanceof Error ? cause.message : 'Não foi possível carregar sua avaliação.',
            )
        })
    }
    return () => controller.abort()
  }, [book.id, owned, state.signedIn, setState, userId])

  if (!ready)
    return <div className="page owned-book-page skeleton" aria-label="Carregando seu livro" />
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

  async function review(event: FormEvent) {
    event.preventDefault()
    if (saveLock.current || !reviewLoaded) return
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setError('Escolha uma nota de 1 a 5 estrelas.')
      return
    }
    saveLock.current = true
    setSaving(true)
    setError('')
    const signal = request.current?.signal
    try {
      const result = payload<{ id: number; rating: number; comment: string | null }>(
        await api(`/library/${book.id}/review`, {
          method: saved ? 'PATCH' : 'POST',
          signal,
          json: { rating, comment: comment.trim() || null },
        }),
      )
      if (signal?.aborted) return
      setState((current) => ({
        ...current,
        reviews: {
          ...current.reviews,
          [book.id]: { id: result.id, rating: result.rating, comment: result.comment ?? '' },
        },
      }))
      notify('Sua avaliação foi salva.')
    } catch (cause) {
      if (!signal?.aborted)
        setError(cause instanceof Error ? cause.message : 'Não foi possível salvar sua avaliação.')
    } finally {
      saveLock.current = false
      if (!signal?.aborted) setSaving(false)
    }
  }

  async function removeReview() {
    if (saveLock.current || !reviewLoaded) return
    saveLock.current = true
    setSaving(true)
    setError('')
    const signal = request.current?.signal
    try {
      await api(`/library/${book.id}/review`, { method: 'DELETE', signal })
      if (signal?.aborted) return
      setState((current) => {
        const reviews = { ...current.reviews }
        delete reviews[book.id]
        return { ...current, reviews }
      })
      setRating(0)
      setComment('')
      notify('Avaliação removida.')
    } catch (cause) {
      if (!signal?.aborted)
        setError(cause instanceof Error ? cause.message : 'Não foi possível remover sua avaliação.')
    } finally {
      saveLock.current = false
      if (!signal?.aborted) setSaving(false)
    }
  }

  async function download() {
    if (book.accessSuspended || downloadLock.current) return
    downloadLock.current = true
    setDownloading(true)
    const signal = request.current?.signal
    try {
      const access = payload<{ url: string; fileName?: string }>(
        await api(`/library/${book.id}/access`, { method: 'POST', signal }),
      )
      // Only forward the signed query to this book's authenticated file proxy.
      const signed = new URL(access.url, 'http://api')
      const response = await fetch(`/api/backend/library/${book.id}/file${signed.search}`, {
        signal,
        credentials: 'same-origin',
        cache: 'no-store',
      })
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null
        throw new Error(body?.message ?? 'O arquivo do livro está indisponível. Tente novamente.')
      }
      const file = await response.blob()
      if (signal?.aborted) return
      const url = URL.createObjectURL(file)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = access.fileName ?? `livro-${book.id}.${book.format.toLowerCase()}`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      notify('Download do livro iniciado.')
    } catch (cause) {
      if (!signal?.aborted)
        notify(cause instanceof Error ? cause.message : 'Não foi possível baixar o livro.')
    } finally {
      downloadLock.current = false
      if (!signal?.aborted) setDownloading(false)
    }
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
                {book.accessSuspended
                  ? 'Acesso suspenso'
                  : percentage === 100
                    ? 'Leitura concluída'
                    : percentage
                      ? 'Continue de onde parou'
                      : 'Pronto para começar'}
              </span>
              <span>{percentage}%</span>
            </p>
          </div>
          <div className="owned-actions">
            {!book.accessSuspended && (
              <>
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
                <Button
                  variant="outline"
                  onClick={download}
                  disabled={downloading || book.hasEbook === false}
                  aria-busy={downloading}
                >
                  <Download size={16} />
                  {downloading ? 'Preparando download…' : `Baixar ${book.format}`}
                </Button>
              </>
            )}
            <Button asChild variant="outline">
              <a href="#sua-avaliacao">
                <Star size={16} />
                Avaliar
              </a>
            </Button>
          </div>
          <p className="owned-sample-note">
            {book.accessSuspended
              ? 'A leitura e o download estão suspensos. Seu progresso continua salvo.'
              : book.hasEbook === false
                ? 'O arquivo desta edição está indisponível no momento.'
                : 'Leia no navegador ou baixe o arquivo da edição disponível na sua biblioteca.'}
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
          <fieldset
            disabled={saving || !reviewLoaded}
            className="rating-field"
            aria-describedby={error ? 'review-error' : undefined}
          >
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
            disabled={saving || !reviewLoaded}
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
            <Button
              type="submit"
              variant="outline"
              disabled={saving || !reviewLoaded}
              aria-busy={saving}
            >
              {saving ? 'Salvando…' : 'Salvar avaliação'}
            </Button>
            {saved && (
              <Button
                type="button"
                variant="destructive"
                disabled={saving || !reviewLoaded}
                onClick={removeReview}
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
