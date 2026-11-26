'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ChevronDown } from 'lucide-react'
import { api } from '@/lib/api-client'
import { mapBook, type RemoteBook } from '@/lib/api-data'
import type { Book } from '@/lib/books'
import { catalogFilterNames, catalogId, parsePriceRange } from '@/lib/search'
import { BookCard } from './book-card'
import { useStore } from './store-provider'
import { Button } from './ui/button'
import { Input } from './ui/input'

type CatalogFilters = { authorId: string; categoryId: string; minPrice: string; maxPrice: string }
type PageInfo = { lastPage: number; total?: number }

function FilterSelect({
  name, label, value, options,
}: {
  name: string
  label: string
  value: string
  options: { id: number; name: string }[]
}) {
  const [selected, setSelected] = useState(value)
  return (
    <div className="grid min-w-0 gap-1 text-sm text-muted-foreground">
      <label htmlFor={name}>{label}</label>
      <span className="relative">
        <select id={name} name={name} value={selected} onChange={(event) => setSelected(event.target.value)}
          className="h-9 w-full appearance-none truncate rounded-md border border-input bg-background pl-3 pr-8 text-base text-foreground shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring md:text-sm">
          <option value="">Todos</option>
          {selected && !options.some((item) => String(item.id) === selected) &&
            <option value={selected}>Selecionado</option>}
          {options.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
      </span>
    </div>
  )
}

function Filters({
  values, rangeError, onChange,
}: {
  values: CatalogFilters
  rangeError: string
  onChange: (values: URLSearchParams) => void
}) {
  const { authors, categories } = useStore()
  const [error, setError] = useState<string | null>(null)
  const message = error ?? rangeError

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const range = parsePriceRange(String(form.get('minPrice') ?? ''), String(form.get('maxPrice') ?? ''))
    setError(range.error)
    if (range.error) return
    const next = new URLSearchParams()
    for (const name of ['authorId', 'categoryId']) {
      const value = catalogId(String(form.get(name) ?? ''))
      if (value) next.set(name, value)
    }
    for (const [name, value] of new URLSearchParams(range.filters)) next.set(name, value)
    onChange(next)
  }

  return (
    <form className="my-6 border-y border-border py-4" onSubmit={submit}>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Filtrar catálogo</legend>
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid w-full max-w-xl grid-cols-2 gap-3 sm:flex-1 sm:basis-72">
            <FilterSelect name="authorId" label="Autor" value={values.authorId} options={authors} />
            <FilterSelect name="categoryId" label="Categoria" value={values.categoryId} options={categories} />
          </div>
          <div className="grid w-full max-w-sm grid-cols-2 gap-3 sm:flex-1 sm:basis-64">
            <label className="grid gap-1 text-sm text-muted-foreground">
              Mínimo (R$)
              <Input name="minPrice" inputMode="decimal" defaultValue={values.minPrice.replace('.', ',')} placeholder="0,00"
                maxLength={9} aria-invalid={!!message} aria-describedby={message ? 'price-range-error' : undefined} />
            </label>
            <label className="grid gap-1 text-sm text-muted-foreground">
              Máximo (R$)
              <Input name="maxPrice" inputMode="decimal" defaultValue={values.maxPrice.replace('.', ',')} placeholder="Sem limite"
                maxLength={9} aria-invalid={!!message} aria-describedby={message ? 'price-range-error' : undefined} />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" type="submit">Aplicar filtro</Button>
            {Object.values(values).some(Boolean) && (
              <Button variant="ghost" type="button" onClick={() => { setError(''); onChange(new URLSearchParams()) }}>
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

function Results({
  query, request, page, pageHref,
}: {
  query: string
  request: string
  page: number
  pageHref: (page: number) => string
}) {
  const { cacheCatalogBooks } = useStore()
  const [result, setResult] = useState<{ books: Book[]; lastPage: number; total: number } | null>(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api<{ data: RemoteBook[]; meta?: PageInfo; metadata?: PageInfo }>(
      '/catalog/books?' + request, { signal: controller.signal },
    ).then((body) => {
      if (controller.signal.aborted) return
      const books = body.data.map(mapBook)
      const meta = body.meta ?? body.metadata
      cacheCatalogBooks(books)
      setResult({ books, lastPage: Math.max(1, meta?.lastPage ?? 1), total: meta?.total ?? books.length })
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted)
        setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os livros.')
    })
    return () => controller.abort()
  }, [request, retry, cacheCatalogBooks])

  if (error)
    return (
      <div className="grid justify-items-start gap-3">
        <p role="alert">{error}</p>
        <Button type="button" variant="outline" onClick={() => { setError(''); setRetry((n) => n + 1) }}>
          Tentar novamente
        </Button>
      </div>
    )
  if (!result) return <p role="status">Carregando livros…</p>
  if (page > result.lastPage)
    return (
      <div className="empty-state">
        <h2>Esta página não está disponível</h2>
        <Link href={pageHref(1)}>Voltar à primeira página</Link>
      </div>
    )

  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground" role="status">
        {result.total} {result.total === 1 ? 'resultado' : 'resultados'}{query && <> para “{query}”</>}
      </p>
      {result.books.length ? (
        <div className="books-grid search-grid">
          {result.books.map((book) => <BookCard key={book.id} book={book} />)}
        </div>
      ) : (
        <div className="empty-state">
          <h2>Nenhum livro encontrado</h2>
          {(query || new URLSearchParams(request).size > 2) && <p>Ajuste a pesquisa ou os filtros.</p>}
        </div>
      )}
      {result.lastPage > 1 && (
        <nav aria-label="Paginação do catálogo" className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {page > 1 && <Button asChild variant="outline"><Link href={pageHref(page - 1)} rel="prev">Anterior</Link></Button>}
          <span className="text-sm text-muted-foreground tabular-nums">Página {page} de {result.lastPage}</span>
          {page < result.lastPage && <Button asChild variant="outline"><Link href={pageHref(page + 1)} rel="next">Próxima</Link></Button>}
        </nav>
      )}
    </>
  )
}

export function CatalogResults({ query }: { query: string }) {
  const pathname = usePathname()
  const search = useSearchParams()
  const values = {
    authorId: catalogId(search.get('authorId')),
    categoryId: catalogId(search.get('categoryId')),
    minPrice: search.get('minPrice') ?? '',
    maxPrice: search.get('maxPrice') ?? '',
  }
  const range = parsePriceRange(values.minPrice, values.maxPrice)
  const page = Number(catalogId(search.get('page'))) || 1
  const request = new URLSearchParams({ page: String(page), perPage: '24' })
  if (query.trim()) request.set('search', query.trim())
  for (const name of ['authorId', 'categoryId'] as const)
    if (values[name]) request.set(name, values[name])
  for (const [name, value] of new URLSearchParams(range.filters)) request.set(name, value)

  function href(params: URLSearchParams) {
    return params.size ? pathname + '?' + params.toString() : '/catalogo'
  }

  function changeFilters(next: URLSearchParams) {
    const params = new URLSearchParams(search.toString())
    params.delete('page')
    for (const name of catalogFilterNames) params.delete(name)
    for (const [name, value] of next) params.set(name, value)
    const nextHref = href(params)
    if (nextHref !== window.location.pathname + window.location.search)
      window.history.pushState(null, '', nextHref)
  }

  function pageHref(next: number) {
    const params = new URLSearchParams(search.toString())
    if (next > 1) params.set('page', String(next))
    else params.delete('page')
    return href(params)
  }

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
      <Filters key={JSON.stringify(values)} values={values} rangeError={range.error} onChange={changeFilters} />
      <Results key={request.toString()} query={query.trim()} request={request.toString()} page={page} pageHref={pageHref} />
    </>
  )
}
