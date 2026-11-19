import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AdminPanel } from '@/components/admin/admin-panel'
import { Button } from '@/components/ui/button'
import { staffSession } from '@/lib/staff-session'

export const metadata: Metadata = { title: 'Painel administrativo' }

export default async function AdminPage() {
  const session = await staffSession()

  if (session.status === 'signed-out') redirect('/entrar?voltar=%2Fadmin')
  if (session.status === 'staff') return <AdminPanel user={session.user} />

  const forbidden = session.status === 'forbidden'
  return (
    <main className="mx-auto grid min-h-svh max-w-xl content-center justify-items-start gap-4 px-6">
      <Link href="/" className="inline-flex items-center gap-3 text-xl text-primary">
        <img src="/orelha-simbolo.svg" width="36" height="35" alt="" />
        Orelha
      </Link>
      <h1 className="font-serif text-primary">
        {forbidden ? 'Acesso restrito à equipe' : 'O painel está indisponível'}
      </h1>
      <p className="text-muted-foreground">
        {forbidden
          ? 'Sua conta pode acessar a loja. Para abrir o painel, entre com uma conta da equipe.'
          : 'Não conseguimos validar sua sessão. Tente abrir o painel novamente.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          {forbidden ? <Link href="/entrar?voltar=%2Fadmin">Entrar com outra conta</Link> : <a href="/admin">Tentar novamente</a>}
        </Button>
        <Button variant="ghost" asChild><Link href="/">Voltar para a loja</Link></Button>
      </div>
    </main>
  )
}
