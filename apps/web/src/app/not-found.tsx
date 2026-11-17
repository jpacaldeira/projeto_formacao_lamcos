import Link from 'next/link'
export default function NotFound() {
  return (
    <main className="page empty-state">
      <h1>Página não encontrada</h1>
      <p>Esse endereço não está disponível.</p>
      <Link href="/">Voltar ao catálogo</Link>
    </main>
  )
}
