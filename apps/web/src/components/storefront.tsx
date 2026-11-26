'use client'
import Link from 'next/link'
import { useEffect } from 'react'
import { hasCatalogFilters } from '@/lib/search'
import { usePathname, useSearchParams } from 'next/navigation'
import { useStore } from './store-provider'
import { PublicProfile } from './public-profile'
import { SiteHeader } from './site-header'
import { Catalog, BookDetail } from './catalog'
import { Cart, Checkout, Orders } from './commerce'
import { Auth, Protected, Profile, Settings } from './account'
import { Library, OwnedBook } from './library'
import { Reader } from './reader'
import { Button } from './ui/button'
export default function Storefront() {
  const { state, bookById, ready, catalogReady, libraryReady, ordersReady, refreshCatalog } = useStore()
  const path = usePathname()
  const params = useSearchParams()
  const parts = path.split('/').filter(Boolean)
  const id = Number(parts[1])
  const book = bookById(id)
  const isReader = parts[0] === 'ler'
  const isAuth = path === '/entrar' || path === '/criar-conta'
  const showShell = !isReader && !isAuth
  const isHome = path === '/' && !params.get('q')?.trim() && !hasCatalogFilters(params)
  const needsCatalog =
    isHome || (parts[0] === 'livros' && !book) ||
    ['carrinho', 'checkout', 'pedidos', 'perfil', 'configuracoes'].includes(parts[0])
  useEffect(() => {
    if (needsCatalog && !catalogReady) void refreshCatalog().catch(() => {})
  }, [needsCatalog, catalogReady, refreshCatalog])
  const needsAccount =
    ['carrinho', 'checkout', 'biblioteca', 'pedidos', 'perfil', 'configuracoes'].includes(
      parts[0],
    ) ||
    (isReader && parts[1] !== 'local')
  const needsLibrary =
    ['carrinho', 'checkout', 'biblioteca', 'perfil'].includes(parts[0]) ||
    (isReader && parts[1] !== 'local')
  const findingOwnedBook =
    parts[0] === 'livros' && !book && (!ready || (state.signedIn && !libraryReady))
  const loading =
    (needsCatalog && !catalogReady) ||
    (needsAccount && !ready) ||
    findingOwnedBook ||
    (state.signedIn && ((needsLibrary && !libraryReady) || (path === '/pedidos' && !ordersReady)))
  let content: React.ReactNode
  if (loading)
    content = (
      <main id="main" className="page empty-state" aria-busy="true">
        Carregando seus dados…
      </main>
    )
  else if (parts[0] === 'leitores') content = <PublicProfile id={id} />
  else if (isReader && parts[1] !== 'local' && state.signedIn && !book)
    content = (
      <main id="main" className="page empty-state">
        <h1>Livro indisponível</h1>
        <Link href="/biblioteca">Voltar à biblioteca</Link>
      </main>
    )
  else if (isReader && parts[1] === 'local') content = <Reader key={path} />
  else if (isReader)
    content = (
      <Protected>
        <Reader key={path} book={book} restart={params.get('reiniciar') === '1'} />
      </Protected>
    )
  else if (path === '/' || path === '/catalogo')
    content = <Catalog query={(params.get('q') ?? '').slice(0, 120)} showAll={path === '/catalogo'} />
  else if (path === '/entrar' || path === '/criar-conta')
    content = (
      <Auth
        key={path}
        signup={path === '/criar-conta'}
        returnTo={params.get('voltar') ?? '/biblioteca'}
      />
    )
  else if (parts[0] === 'livros' && book) content = <BookDetail key={book.id} book={book} />
  else if (path === '/carrinho') content = <Cart />
  else if (path === '/checkout')
    content = (
      <Protected>
        <Checkout />
      </Protected>
    )
  else if (path === '/pedidos')
    content = (
      <Protected>
        <Orders approved={params.get('aprovado') === '1'} />
      </Protected>
    )
  else if (path === '/biblioteca')
    content = (
      <Protected>
        <Library />
      </Protected>
    )
  else if (parts[0] === 'biblioteca' && book)
    content = (
      <Protected>
        <OwnedBook key={id} book={book} />
      </Protected>
    )
  else if (path === '/perfil')
    content = (
      <Protected>
        <Profile />
      </Protected>
    )
  else if (path === '/configuracoes')
    content = (
      <Protected>
        <Settings />
      </Protected>
    )
  else
    content = (
      <main id="main" className="page empty-state">
        <h1>Página não encontrada</h1>
        <Button asChild>
          <Link href="/">Voltar ao catálogo</Link>
        </Button>
      </main>
    )
  return (
    <>
      {!isReader && (
        <a className="skip-link" href="#main">
          Pular para o conteúdo
        </a>
      )}
      {showShell && <SiteHeader />}
      {content}
      {showShell && (
        <footer className="site-footer">
          <Link href="/">Orelha</Link>
          <span>Livros digitais · pagamento simulado, sem cobrança real</span>
          <Link href="/biblioteca">Meus livros</Link>
        </footer>
      )}
    </>
  )
}
