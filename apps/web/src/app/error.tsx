'use client'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="page empty-state">
      <h1>Não foi possível abrir esta página</h1>
      <p>Tente novamente. Os dados já salvos no navegador serão preservados.</p>
      <button type="button" onClick={reset}>
        Tentar novamente
      </button>
    </main>
  )
}
