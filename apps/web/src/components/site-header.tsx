'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import {
  ShoppingBag,
  Search,
  UserRound,
  BookOpen,
  Receipt,
  Settings,
  LayoutDashboard,
  LogOut,
  Tag,
  X,
} from 'lucide-react'
import { api } from '@/lib/api-client'
import { mapBook, type RemoteBook } from '@/lib/api-data'
import type { Book } from '@/lib/books'
import { useStore } from './store-provider'
import { BookCover } from './book-cover'
import { Button } from './ui/button'
import { catalogFilterNames, catalogId, parsePriceRange, searchBooks } from '@/lib/search'
import { normalize } from '@/lib/utils'
import { isStaffRole } from '@/lib/admin-access'
export function SiteHeader() {
  const { state, ready, notify, books, authors: people, categories: groups, catalogReady, logout } = useStore()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const currentQuery = (searchParams.get('q') ?? '').slice(0, 120)
  const [query, setQuery] = useState(currentQuery)
  const [debounced, setDebounced] = useState(currentQuery)
  useEffect(() => {
    setQuery(currentQuery)
    setDebounced(currentQuery)
  }, [currentQuery])
  const [open, setOpen] = useState(false)
  const area = useRef<HTMLDivElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 180)
    return () => clearTimeout(t)
  }, [query])
  useEffect(() => {
    function close(e: PointerEvent) {
      if (!area.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  const inCatalog = pathname === '/' || pathname === '/catalogo'
  const filters = new URLSearchParams(inCatalog
    ? parsePriceRange(searchParams.get('minPrice') ?? '', searchParams.get('maxPrice') ?? '').filters
    : '')
  const authorId = inCatalog ? catalogId(searchParams.get('authorId')) : ''
  const categoryId = inCatalog ? catalogId(searchParams.get('categoryId')) : ''
  if (authorId) filters.set('authorId', authorId)
  if (categoryId) filters.set('categoryId', categoryId)
  const min = Math.round(Number(filters.get('minPrice') ?? -Infinity) * 100)
  const max = Math.round(Number(filters.get('maxPrice') ?? Infinity) * 100)
  const localResults = searchBooks(debounced, books.filter((book) =>
    book.price >= min && book.price <= max &&
    (!authorId || book.authors?.some((author) => author.id === Number(authorId))) &&
    (!categoryId || book.categories?.some((category) => category.id === Number(categoryId))),
  ))

  const [suggestions, setSuggestions] = useState<{ request: string; books: Book[] }>()
  const suggestionParams = new URLSearchParams(filters)
  suggestionParams.set('search', debounced.trim())
  suggestionParams.set('perPage', '4')
  const suggestionRequest = suggestionParams.toString()
  const needsSuggestions = !catalogReady && open && !!debounced.trim()
  useEffect(() => {
    if (!needsSuggestions) return
    const controller = new AbortController()
    api<{ data: RemoteBook[] }>('/catalog/books?' + suggestionRequest, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted)
          setSuggestions({ request: suggestionRequest, books: data.map(mapBook) })
      })
      .catch(() => { /* Cached books still provide suggestions. */ })
    return () => controller.abort()
  }, [needsSuggestions, suggestionRequest])
  const results = needsSuggestions && suggestions?.request === suggestionRequest
    ? suggestions.books : localResults

  function searchHref(term: string, filter?: { name: 'authorId' | 'categoryId'; id: number }) {
    const params = new URLSearchParams()
    if (term.trim()) params.set('q', term.trim())
    for (const name of catalogFilterNames) {
      const value = filters.get(name)
      if (value) params.set(name, value)
    }
    if (filter) params.set(filter.name, String(filter.id))
    const target = filter || pathname === '/catalogo' ? '/catalogo' : '/'
    return params.size ? target + '?' + params.toString() : target
  }
  const normalizedQuery = normalize(debounced)
  const authors = people.filter(({ name }) => normalize(name).includes(normalizedQuery)).slice(0, 3)
  const categories = groups.filter(({ name }) => normalize(name).includes(normalizedQuery)).slice(0, 3)
  const links = [
    ...(isStaffRole(state.role)
      ? [{ href: '/admin', label: 'Painel administrativo', icon: LayoutDashboard }]
      : []),
    { href: '/perfil', label: 'Meu perfil', icon: UserRound },
    { href: '/biblioteca', label: 'Meus livros', icon: BookOpen },
    { href: '/pedidos', label: 'Meus pedidos', icon: Receipt },
    { href: '/configuracoes', label: 'Configurações', icon: Settings },
  ]
  return (
    <>
      <div className="demo-ribbon">
        Demonstração interativa <span>· livros fictícios e compras sem cobrança</span>
      </div>
      <header className="site-header" data-ready={ready || undefined}>
        <div className="header-inner">
          <Link className="brand" href="/" aria-label="Orelha — catálogo">
            <img src="/orelha-simbolo.svg" width="42" height="38" alt="" />
            <span>Orelha</span>
          </Link>
          <div className="global-search" ref={area}>
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault()
                setOpen(false)
                router.push(searchHref(query))
              }}
            >
              <Search size={18} aria-hidden="true" />
              <input
                maxLength={120}
                ref={searchInput}
                aria-label="Buscar no catálogo"
                placeholder="Buscar por livro, autor ou categoria"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setOpen(true)
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setOpen(false)
                  if (e.key === 'ArrowDown' && open) {
                    e.preventDefault()
                    area.current?.querySelector<HTMLAnchorElement>('.search-suggestions a')?.focus()
                  }
                }}
                aria-expanded={open && debounced.trim().length > 0}
                aria-controls="search-suggestions"
                autoComplete="off"
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Limpar pesquisa"
                  onClick={() => {
                    setQuery('')
                    setDebounced('')
                    setOpen(false)
                    searchInput.current?.focus()
                  }}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
              <button type="submit" className="sr-only">
                Pesquisar
              </button>
            </form>
            {open && debounced.trim() && (
              <div className="search-suggestions" id="search-suggestions">
                <section>
                  <h2>Livros</h2>
                  {results.slice(0, 4).map((book) => (
                    <Link
                      href={'/livros/' + book.id}
                      key={book.id}
                      onClick={() => setOpen(false)}
                      className="suggestion"
                    >
                      <BookCover book={book} miniature />
                      <span>
                        <strong>{book.title}</strong>
                        <small>{book.author}</small>
                      </span>
                    </Link>
                  ))}
                  {!results.length && <p>Nenhum resultado. Tente outro título ou autor.</p>}
                </section>
                {authors.length > 0 && (
                  <section>
                    <h2>Autores</h2>
                    {authors.map(({ id, name }) => (
                      <Link
                        key={id}
                        href={searchHref('', { name: 'authorId', id })}
                        onClick={() => setOpen(false)}
                        className="suggestion"
                      >
                        <span className="suggestion-person" aria-hidden="true">
                          {name
                            .split(' ')
                            .map((s) => s[0])
                            .slice(0, 2)
                            .join('')}
                        </span>
                        {name}
                      </Link>
                    ))}
                  </section>
                )}
                {categories.length > 0 && (
                  <section>
                    <h2>Categorias</h2>
                    {categories.map(({ id, name }) => (
                      <Link
                        key={id}
                        href={searchHref('', { name: 'categoryId', id })}
                        onClick={() => setOpen(false)}
                        className="suggestion"
                      >
                        <Tag size={17} aria-hidden="true" />
                        {name}
                      </Link>
                    ))}
                  </section>
                )}
                <Link
                  className="all-results"
                  href={searchHref(query)}
                  onClick={() => setOpen(false)}
                >
                  Ver todos os resultados
                </Link>
              </div>
            )}
          </div>
          <nav className="header-actions" aria-label="Sua conta e carrinho">
            <Button asChild size="icon" variant="ghost">
              <Link
                href="/carrinho"
                aria-label={`Carrinho, ${ready ? state.cart.length : 0} livros`}
                className="cart-trigger"
              >
                <ShoppingBag size={21} />
                {ready && state.cart.length > 0 && (
                  <span className="cart-counter">{state.cart.length}</span>
                )}
              </Link>
            </Button>
            <span className="header-divider" />
            {ready && state.signedIn ? (
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Abrir menu da conta">
                    <span className="avatar avatar-small">
                      {state.profile.avatar ? (
                        <img src={state.profile.avatar} alt="" />
                      ) : (
                        state.profile.name
                          .split(' ')
                          .map((s) => s[0])
                          .slice(0, 2)
                          .join('')
                      )}
                    </span>
                  </Button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content className="account-menu" sideOffset={12} align="end">
                    <DropdownMenu.Label className="menu-name">
                      {state.profile.name}
                    </DropdownMenu.Label>
                    {links.map((link) => (
                      <DropdownMenu.Item asChild key={link.href}>
                        {link.href === '/admin' ? (
                          <a href={link.href}><link.icon size={17} />{link.label}</a>
                        ) : (
                          <Link href={link.href}><link.icon size={17} />{link.label}</Link>
                        )}
                      </DropdownMenu.Item>
                    ))}
                    <DropdownMenu.Separator className="menu-separator" />
                    <DropdownMenu.Item
                      onSelect={() => {
                        void logout()
                          .then(() => {
                            router.push('/')
                            notify('Você saiu da sua conta.')
                          })
                          .catch((e) => notify(e.message))
                      }}
                      className="menu-logout"
                    >
                      <LogOut size={17} />
                      Desconectar
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            ) : (
              <Button asChild variant="outline">
                <Link href="/entrar">Entrar</Link>
              </Button>
            )}
          </nav>
        </div>
      </header>
    </>
  )
}
