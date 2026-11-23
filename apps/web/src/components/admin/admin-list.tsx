import { useEffect, useState } from 'react'
import { api, ApiError, payload } from '@/lib/api-client'
import { Button } from '@/components/ui/button'

type ListResult<T> = {
  data: T[]
  metadata: { lastPage: number }
}

export function useAdminList<T>(endpoint: string, filters: string, perPage = 20) {
  const [position, setPosition] = useState({ filters, page: 1 })
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ key: string; rows: T[]; lastPage: number; error: string }>()
  const page = position.filters === filters ? position.page : 1
  const params = new URLSearchParams(filters)
  params.set('page', String(page))
  params.set('perPage', String(perPage))
  const url = `${endpoint}?${params}`
  const key = `${url}:${revision}`

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const body = await api<ListResult<T>>(url, { signal: controller.signal })
        if (controller.signal.aborted) return
        if (!Array.isArray(body?.data) || !Number.isInteger(body.metadata?.lastPage))
          throw new ApiError('Não foi possível ler a lista devolvida pela API.', 502)
        const lastPage = Math.max(1, body.metadata.lastPage)
        if (page > lastPage) {
          setPosition({ filters, page: lastPage })
          return
        }
        setResult({ key, rows: body.data, lastPage, error: '' })
      } catch (cause) {
        if (!controller.signal.aborted) {
          setResult({ key, rows: [], lastPage: 1, error: adminError(cause, 'Não foi possível carregar a lista.') })
        }
      }
    }, new URLSearchParams(filters).has('search') ? 220 : 0)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [filters, key, page, url])

  const current = result?.key === key ? result : undefined
  return {
    page,
    rows: current?.rows ?? [],
    lastPage: current?.lastPage ?? 1,
    loading: !current,
    error: current?.error ?? '',
    setPage: (next: number) => setPosition({ filters, page: next }),
    reload: () => setRevision((previous) => previous + 1),
  }
}

export function adminError(cause: unknown, fallback: string) {
  return cause instanceof Error ? cause.message : fallback
}

export function useAdminData<T>(url: string) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ key: string; data?: T; error: string }>()
  const key = `${url}:${revision}`
  useEffect(() => {
    const controller = new AbortController()
    api(url, { signal: controller.signal })
      .then((body) => {
        if (!controller.signal.aborted) setResult({ key, data: payload<T>(body), error: '' })
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setResult({ key, error: adminError(cause, 'Não foi possível carregar os dados.') })
      })
    return () => controller.abort()
  }, [key, url])
  const current = result?.key === key ? result : undefined
  return {
    data: current?.data,
    loading: !current,
    error: current?.error ?? '',
    reload: () => setRevision((previous) => previous + 1),
  }
}

export function AdminListFeedback({ loading, error, reload }: {
  loading: boolean
  error: string
  reload: () => void
}) {
  if (loading) return <p role="status" className="text-sm text-muted-foreground">Carregando…</p>
  if (!error) return null
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p role="alert" className="text-sm text-destructive">{error}</p>
      <Button type="button" variant="outline" size="sm" onClick={reload}>Tentar novamente</Button>
    </div>
  )
}

export function AdminPagination({ page, lastPage, setPage, label, disabled }: {
  page: number
  lastPage: number
  setPage: (page: number) => void
  label: string
  disabled?: boolean
}) {
  if (lastPage <= 1) return null
  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-3">
      <Button type="button" variant="outline" size="sm" disabled={disabled || page <= 1} onClick={() => setPage(page - 1)}>Anterior</Button>
      <span className="text-sm text-muted-foreground">Página {page} de {lastPage}</span>
      <Button type="button" variant="outline" size="sm" disabled={disabled || page >= lastPage} onClick={() => setPage(page + 1)}>Próxima</Button>
    </nav>
  )
}
