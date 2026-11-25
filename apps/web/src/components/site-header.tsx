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
import { useStore } from './store-provider'
import { BookCover } from './book-cover'
import { Button } from './ui/button'
import { parsePriceRange, searchBooks } from '@/lib/search'
import { normalize } from '@/lib/utils'
import { isStaffRole } from '@/lib/admin-access'
export function SiteHeader() {
  const { state, ready, notify, books, logout } = useStore()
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
  const range = pathname === '/' || pathname === '/catalogo'
    ? parsePriceRange(searchParams.get('minPrice') ?? '', searchParams.get('maxPrice') ?? '').filters
    : ''
  const priceParams = new URLSearchParams(range)
  const min = Math.round(Number(priceParams.get('minPrice') ?? -Infinity) * 100)
  const max = Math.round(Number(priceParams.get('maxPrice') ?? Infinity) * 100)
  const results = searchBooks(debounced, range
    ? books.filter(({ price }) => price >= min && price <= max)
    : books)

  function searchHref(term: string) {
    const params = new URLSearchParams()
    if (term.trim()) params.set('q', term.trim())
    for (const [name, value] of priceParams) params.set(name, value)
    return params.size ? '/?' + params.toString() : '/'
  }
  const authors = [...new Set(results.map((b) => b.author))].filter((a) =>
    normalize(a).includes(normalize(debounced)),
  )
  const categories = [...new Set(results.map((b) => b.category))].filter((c) =>
    normalize(c).includes(normalize(debounced)),
  )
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
                    {authors.slice(0, 3).map((author) => (
                      <Link
                        key={author}
                        href={searchHref(author)}
                        onClick={() => setOpen(false)}
                        className="suggestion"
                      >
                        <span className="suggestion-person" aria-hidden="true">
                          {author
                            .split(' ')
                            .map((s) => s[0])
                            .slice(0, 2)
                            .join('')}
                        </span>
                        {author}
                      </Link>
                    ))}
                  </section>
                )}
                {categories.length > 0 && (
                  <section>
                    <h2>Categorias</h2>
                    {categories.map((c) => (
                      <Link
                        key={c}
                        href={searchHref(c)}
                        onClick={() => setOpen(false)}
                        className="suggestion"
                      >
                        <Tag size={17} aria-hidden="true" />
                        {c}
                      </Link>
                    ))}
                  </section>
                )}
                <Link
                  className="all-results"
                  href={'/?q=' + encodeURIComponent(query)}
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
