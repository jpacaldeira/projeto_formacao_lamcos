'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft } from 'lucide-react'
import { listAll } from '@/lib/api-client'
import { mapBook, type RemoteBook } from '@/lib/api-data'
import type { Book } from '@/lib/books'
import { parsePriceRange, searchBooks } from '@/lib/search'
import { BookCard } from './book-card'
import { useStore } from './store-provider'
import { Button } from './ui/button'
import { Input } from './ui/input'

function PriceRangeFilter({ min, max, rangeError }: { min: string; max: string; rangeError: string }) {
  const pathname = usePathname()
  const search = useSearchParams()
  const [error, setError] = useState('')
  const message = error || rangeError

  function changeRange(filters: string) {
    const next = new URLSearchParams(search.toString())
    next.delete('minPrice')
    next.delete('maxPrice')
    for (const [name, value] of new URLSearchParams(filters)) next.set(name, value)
    const query = next.toString()
    const href = query ? pathname + '?' + query : pathname
    if (href !== window.location.pathname + window.location.search)
      window.history.pushState(null, '', href)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const range = parsePriceRange(String(form.get('minPrice') ?? ''), String(form.get('maxPrice') ?? ''))
    setError(range.error)
    if (!range.error) changeRange(range.filters)
  }

  return (
    <form className="my-6 border-y border-border py-4" onSubmit={submit}>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Faixa de preço</legend>
        <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
          <label className="grid min-w-28 max-w-36 flex-1 gap-1 text-sm text-muted-foreground">
            Mínimo (R$)
            <Input name="minPrice" inputMode="decimal" defaultValue={min.replace('.', ',')} placeholder="0,00"
              maxLength={9} aria-invalid={!!message} aria-describedby={message ? 'price-range-error' : undefined} />
          </label>
          <label className="grid min-w-28 max-w-36 flex-1 gap-1 text-sm text-muted-foreground">
            Máximo (R$)
            <Input name="maxPrice" inputMode="decimal" defaultValue={max.replace('.', ',')} placeholder="Sem limite"
              maxLength={9} aria-invalid={!!message} aria-describedby={message ? 'price-range-error' : undefined} />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" type="submit">Aplicar filtro</Button>
            {(search.has('minPrice') || search.has('maxPrice')) && (
              <Button variant="ghost" type="button" onClick={() => { setError(''); changeRange('') }}>
                Limpar filtro
              </Button>
            )}
          </div>
        </div>
      </fieldset>
      {message && <p id="price-range-error" role="alert" className="mt-2 text-sm text-destructive">{message}</p>}
    </form>
  )
}

function Results({ query, books, filters }: { query: string; books: Book[]; filters: string }) {
  const { cacheCatalogBooks } = useStore()
  const [filtered, setFiltered] = useState<Book[] | null>(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    if (!filters) return
    const controller = new AbortController()
    listAll<RemoteBook>('/catalog/books?' + filters, controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return
        const found = list.map(mapBook)
        cacheCatalogBooks(found)
        setFiltered(found)
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os livros.')
      })
    return () => controller.abort()
  }, [filters, retry, cacheCatalogBooks])

  if (error)
    return (
      <div className="grid justify-items-start gap-3">
        <p role="alert">{error}</p>
        <Button type="button" variant="outline" onClick={() => { setError(''); setRetry((n) => n + 1) }}>
          Tentar novamente
        </Button>
      </div>
    )
  if (filters && !filtered) return <p role="status">Carregando livros…</p>

  const results = searchBooks(query, filtered ?? books)
  return (
    <>
      {(query || filters) && (
        <p className="mb-4 text-sm text-muted-foreground" role="status">
          {results.length} {results.length === 1 ? 'resultado' : 'resultados'}{query && ` para “${query}”`}
        </p>
      )}
      {results.length ? (
        <div className="books-grid search-grid">
          {results.map((book) => <BookCard key={book.id} book={book} />)}
        </div>
      ) : (
        <div className="empty-state">
          <h2>{query || filters ? 'Nenhum livro encontrado' : 'Ainda não há livros publicados no catálogo.'}</h2>
          {filters ? <p>Ajuste a faixa de preço ou limpe o filtro.</p> :
            query && <p>Experimente buscar pelo nome do autor ou por uma categoria.</p>}
        </div>
      )}
    </>
  )
}

export function CatalogResults({ query, books }: { query: string; books: Book[] }) {
  const search = useSearchParams()
  const min = search.get('minPrice') ?? ''
  const max = search.get('maxPrice') ?? ''
  const range = parsePriceRange(min, max)

  return (
    <>
      <div className="catalog-intro">
        <h1>{query ? 'Resultados da pesquisa' : 'Catálogo completo'}</h1>
      </div>
      <Button asChild variant="ghost">
        <Link href="/">
          <ArrowLeft size={17} aria-hidden="true" />
          Voltar ao catálogo
        </Link>
      </Button>
      <PriceRangeFilter key={JSON.stringify([min, max])} min={min} max={max} rangeError={range.error} />
      <Results key={range.filters} query={query} books={books} filters={range.filters} />
    </>
  )
}
