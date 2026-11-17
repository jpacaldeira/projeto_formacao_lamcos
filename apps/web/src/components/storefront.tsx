'use client'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { bookById } from '@/lib/books'
import { SiteHeader } from './site-header'
import { Catalog, BookDetail } from './catalog'
import { Cart, Checkout, Orders } from './commerce'
import { Auth, Protected, Profile, Settings } from './account'
import { Library, OwnedBook } from './library'
import { Reader } from './reader'
import { Button } from './ui/button'
export default function Storefront() {
  const path = usePathname()
  const params = useSearchParams()
  const parts = path.split('/').filter(Boolean)
  const id = Number(parts[1])
  const book = bookById(id)
  const isReader = parts[0] === 'ler'
  const isAuth = path === '/entrar' || path === '/criar-conta'
  const showShell = !isReader && !isAuth
  let content: React.ReactNode
  if (isReader)
    content = (
      <Protected>
        <Reader key={path} book={book} restart={params.get('reiniciar') === '1'} />
      </Protected>
    )
  else if (path === '/') content = <Catalog query={(params.get('q') ?? '').slice(0, 120)} />
  else if (path === '/entrar' || path === '/criar-conta')
    content = (
      <Auth
        key={path}
        signup={path === '/criar-conta'}
        returnTo={params.get('voltar') ?? '/biblioteca'}
      />
    )
  else if (parts[0] === 'livros' && book) content = <BookDetail book={book} />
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
          <span>Livros e conteúdo fictícios · demonstração sem cobrança</span>
          <Link href="/biblioteca">Meus livros</Link>
        </footer>
      )}
    </>
  )
}
