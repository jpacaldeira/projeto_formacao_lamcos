import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import Storefront from '@/components/storefront'

export default async function Page({ params }: { params: Promise<{ route?: string[] }> }) {
  const { route = [] } = await params
  const single = [
    'catalogo',
    'entrar',
    'criar-conta',
    'carrinho',
    'checkout',
    'pedidos',
    'biblioteca',
    'perfil',
    'configuracoes',
  ]
  if (
    route.length > 2 ||
    (route.length === 1 && !single.includes(route[0])) ||
    (route.length === 2 &&
      (!['livros', 'biblioteca', 'ler', 'leitores'].includes(route[0]) ||
        (!(route[0] === 'ler' && route[1] === 'local') &&
          (!/^[1-9]\d*$/.test(route[1]) || Number(route[1]) > 2147483647))))
  )
    notFound()
  return (
    <Suspense fallback={<main className="page skeleton" aria-label="Carregando Orelha" />}>
      <Storefront />
    </Suspense>
  )
}
