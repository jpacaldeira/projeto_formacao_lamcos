'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Pencil, Plus, Search } from 'lucide-react'
import { api, ApiError, assetUrl, payload } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AdminPicker, type SelectedRecord } from './admin-picker'
import styles from './admin.module.css'

type DirectoryKind = 'autores' | 'categorias'
type Entry = {
  id: number
  name: string
  bio?: string | null
  nationality?: string | null
  birthDate?: string | null
  photoUrl?: string | null
  description?: string | null
  slug?: string
  displayOrder?: number
  parentId?: number | null
}
type Page = { data: Entry[]; metadata: { lastPage: number } }

const directory = {
  autores: { endpoint: '/authors', title: 'Autores', create: 'Novo autor', edit: 'Editar autor', notes: 'Biografia', column: 'Nacionalidade' },
  categorias: { endpoint: '/categories', title: 'Categorias', create: 'Nova categoria', edit: 'Editar categoria', notes: 'Descrição', column: 'Slug' },
} as const

export function AdminDirectory({ kind, busy, setBusy }: {
  kind: DirectoryKind
  busy: boolean
  setBusy: (busy: boolean) => void
}) {
  const labels = directory[kind]
  const isAuthors = kind === 'autores'
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState('')
  const [revision, setRevision] = useState(0)
  const [editing, setEditing] = useState<Entry | null>(null)
  const [parent, setParent] = useState<SelectedRecord | null>(null)
  const [confirmingRemoval, setConfirmingRemoval] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const createButton = useRef<HTMLButtonElement>(null)
  const removeButton = useRef<HTMLButtonElement>(null)
  const focusReturn = useRef<HTMLButtonElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing || busy || !focusReturn.current) return
    const target = focusReturn.current
    const available = target.isConnected && !target.disabled ? target : createButton.current
    available?.focus()
    focusReturn.current = null
  }, [editing, busy])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setListError('')
    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams({ page: String(page), perPage: '20' })
      if (query.trim()) params.set('search', query.trim())
      try {
        const result = await api<Page>(`${labels.endpoint}?${params}`, { signal: controller.signal })
        if (controller.signal.aborted) return
        if (!Array.isArray(result?.data) || !Number.isInteger(result.metadata?.lastPage)) {
          throw new ApiError('Não foi possível ler a lista devolvida pela API.', 502)
        }
        const last = Math.max(1, result.metadata.lastPage)
        if (page > last) {
          setPage(last)
          return
        }
        setEntries(result.data)
        setLastPage(last)
      } catch (cause) {
        if (!controller.signal.aborted)
          setListError(cause instanceof Error ? cause.message : 'Não foi possível carregar a lista.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 220)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [labels.endpoint, page, query, revision])

  const currentParentId = editing?.parentId
  useEffect(() => {
    if (!currentParentId) return
    const controller = new AbortController()
    api(`/categories/${currentParentId}`, { signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return
        const category = payload<Entry>(result)
        setParent((choice) => choice?.id === currentParentId ? { id: category.id, label: category.name } : choice)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [currentParentId])

  function open(entry: Entry, trigger: HTMLButtonElement) {
    setError('')
    setFeedback('')
    setConfirmingRemoval(false)
    focusReturn.current = trigger
    setParent(entry.parentId ? {
      id: entry.parentId,
      label: entries.find(({ id }) => id === entry.parentId)?.name ?? `Categoria #${entry.parentId}`,
    } : null)
    setEditing(entry)
  }

  function close(focus = focusReturn.current) {
    focusReturn.current = focus
    setEditing(null)
    setConfirmingRemoval(false)
    setError('')
  }

  function refresh() {
    setLoading(true)
    setRevision((previous) => previous + 1)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing || busy || confirmingRemoval) return
    const fields = new FormData(event.currentTarget)
    const asText = (value: unknown) => String(value ?? '').replace(/\r\n?/g, '\n').trim()
    const field = (name: string) => asText(fields.get(name))
    const name = field('name')
    if (!name) {
      setError('Informe um nome.')
      return
    }
    const notes = field('description') || null
    const slug = field('slug')
    const values = isAuthors
      ? { name, bio: notes, nationality: field('nationality') || null, birthDate: field('birthDate') || null }
      : { name, description: notes, displayOrder: Number(field('displayOrder')), parentId: parent?.id ?? null, ...(slug && { slug }) }
    const editingExisting = editing.id > 0
    const json = editingExisting
      ? Object.fromEntries(
          Object.entries(values).filter(([key, value]) => asText(value) !== asText(editing[key as keyof Entry])),
        )
      : values
    if (editingExisting && !Object.keys(json).length) {
      close()
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await api<{ warnings?: { message: string }[] }>(
        editingExisting ? `${labels.endpoint}/${editing.id}` : labels.endpoint,
        { method: editingExisting ? 'PATCH' : 'POST', json },
      )
      close()
      const notice = editingExisting ? 'Alterações salvas.' : 'Cadastro concluído.'
      const warnings = Array.isArray(result?.warnings) && result.warnings.map(({ message }) => message).join(' ')
      setFeedback(warnings ? `${notice} ${warnings}` : notice)
      refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar.')
    } finally {
      setBusy(false)
    }
  }

  async function savePhoto(remove: boolean) {
    if (!editing?.id || busy) return
    const file = photoInput.current?.files?.[0]
    setError('')
    setFeedback('')
    if (!remove && (!file || file.size > 2 * 1024 * 1024)) {
      setError('Selecione uma foto de até 2 MB.')
      return
    }
    setBusy(true)
    try {
      const endpoint = `/authors/${editing.id}/photo`
      if (remove) {
        await api(endpoint, { method: 'DELETE' })
        setEditing({ ...editing, photoUrl: null })
      } else if (file) {
        const body = new FormData()
        body.set('photo', file)
        const author = payload<Entry>(await api(endpoint, { method: 'POST', body }))
        setEditing({ ...editing, photoUrl: author.photoUrl })
        if (photoInput.current) photoInput.current.value = ''
      }
      setFeedback(remove ? 'Foto removida.' : 'Foto atualizada.')
      refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível atualizar a foto.')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!editing?.id || !confirmingRemoval || busy) return
    setBusy(true)
    setError('')
    try {
      await api(`${labels.endpoint}/${editing.id}`, { method: 'DELETE' })
      close(createButton.current)
      setFeedback('Registro excluído.')
      refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível excluir.')
    } finally {
      setBusy(false)
    }
  }

  function changePage(next: number) {
    setLoading(true)
    setPage(next)
  }

  function cancelRemoval() {
    setConfirmingRemoval(false)
    setError('')
    requestAnimationFrame(() => removeButton.current?.focus())
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-3.5 left-3 text-muted-foreground" size={16} aria-hidden />
          <Input
            type="search"
            className="pl-9 text-sm"
            aria-label={`Buscar ${kind}`}
            placeholder={`Buscar ${kind}`}
            maxLength={255}
            value={query}
            onChange={(event) => {
              setLoading(true)
              setQuery(event.target.value)
              setPage(1)
            }}
          />
        </label>
        <Button ref={createButton} type="button" disabled={busy} onClick={(event) => open({ id: 0, name: '' }, event.currentTarget)}>
          <Plus size={17} aria-hidden /> {labels.create}
        </Button>
      </div>
      {editing && (
        <form key={editing.id} className={`${styles.panel} grid max-w-2xl gap-4 p-5`} onSubmit={save} onInput={() => setError('')}>
          <h2 className={styles.sectionTitle}>{editing.id ? labels.edit : labels.create}</h2>
          <fieldset disabled={busy || confirmingRemoval} className="grid min-w-0 gap-4">
            <label className="grid gap-1 text-sm">
              Nome
              <Input autoFocus name="name" maxLength={255} defaultValue={editing.name} required />
            </label>
            <label className="grid gap-1 text-sm">
              {labels.notes}
              <textarea name="description" rows={3} defaultValue={(isAuthors ? editing.bio : editing.description) ?? ''} className="rounded-lg border border-input bg-background px-3 py-2" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              {isAuthors ? (
                <>
                  <label className="grid gap-1 text-sm">
                    Nacionalidade
                    <Input name="nationality" maxLength={100} defaultValue={editing.nationality ?? ''} />
                  </label>
                  <label className="grid gap-1 text-sm">
                    Data de nascimento
                    <Input type="date" name="birthDate" max="9999-12-31" defaultValue={editing.birthDate ?? ''} />
                  </label>
                </>
              ) : (
                <>
                  <label className="grid gap-1 text-sm">
                    Slug
                    <Input name="slug" maxLength={255} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={editing.slug ?? ''} required={Boolean(editing.id)} placeholder="Gerado pelo nome" />
                  </label>
                  <label className="grid gap-1 text-sm">
                    Ordem de exibição
                    <Input type="number" name="displayOrder" min={0} max={2147483647} step={1} defaultValue={editing.displayOrder ?? 0} />
                  </label>
                </>
              )}
            </div>
            {!isAuthors && (
              <div className="grid max-w-sm gap-1">
                <span className="text-sm">Categoria pai</span>
                <AdminPicker<Entry> label="Selecionar categoria pai" endpoint="/categories" fixedFilters="rootOnly=true"
                  value={parent} onChange={setParent} displayName={(entry) => entry.name}
                  excludeId={editing.id} disabled={busy || confirmingRemoval} />
              </div>
            )}
            {isAuthors && editing.id > 0 && (
              <div className="grid min-w-0 gap-2 border-t border-border pt-4">
                {assetUrl(editing.photoUrl) && (
                  <img src={assetUrl(editing.photoUrl)} width="64" height="64" className="size-16 rounded-full object-cover" alt={`Foto de ${editing.name}`} />
                )}
                <label className="grid gap-1 text-sm">
                  Foto do autor
                  <Input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" />
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => void savePhoto(false)}>Enviar foto</Button>
                  {editing.photoUrl && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => {
                      if (window.confirm(`Remover a foto de ${editing.name}?`)) void savePhoto(true)
                    }}>Remover foto</Button>
                  )}
                </div>
              </div>
            )}
          </fieldset>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {confirmingRemoval ? (
            <div className="grid gap-2">
              <p>Excluir “{editing.name}”?</p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="destructive" disabled={busy} onClick={remove}>{busy ? 'Excluindo…' : 'Confirmar exclusão'}</Button>
                <Button autoFocus type="button" variant="ghost" disabled={busy} onClick={cancelRemoval}>Voltar</Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => close()}>Cancelar</Button>
              {editing.id > 0 && <Button ref={removeButton} type="button" variant="destructive" disabled={busy} onClick={() => { setConfirmingRemoval(true); setError('') }}>Excluir</Button>}
            </div>
          )}
        </form>
      )}
      {feedback && <p role="status" className="text-sm text-muted-foreground">{feedback}</p>}
      {listError && (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-destructive">{listError}</p>
          <Button variant="outline" size="sm" onClick={refresh}>Tentar novamente</Button>
        </div>
      )}
      <div className={`${styles.panel} ${styles.tableScroll}`} aria-busy={loading}>
        <table className={styles.table} aria-label={labels.title}>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col" className={styles.optionalColumn}>{labels.notes}</th>
              <th scope="col" className={styles.optionalColumn}>{labels.column}</th>
              <th scope="col"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => {
              const notes = isAuthors ? entry.bio : entry.description
              const detail = isAuthors ? entry.nationality : entry.slug
              return (
                <tr key={entry.id}>
                  <td>
                    <span>{entry.name}</span>
                    {notes && <span className={styles.mobileMeta}>{notes}</span>}
                    {detail && <span className={styles.mobileMeta}>{detail}</span>}
                  </td>
                  <td className={`${styles.optionalColumn} max-w-sm break-words text-muted-foreground`}>{notes || '—'}</td>
                  <td className={styles.optionalColumn}>{detail || '—'}</td>
                  <td className="text-right">
                    <Button variant="ghost" size="sm" disabled={busy || loading || !!listError} aria-label={`Editar ${entry.name}`} onClick={(event) => open(entry, event.currentTarget)}>
                      <Pencil size={15} aria-hidden /> <span className="hidden sm:inline">Editar</span>
                    </Button>
                  </td>
                </tr>
              )
            })}
            {!entries.length && (
              <tr><td colSpan={4} className="text-muted-foreground">
                {loading ? 'Carregando…' : listError ? 'Lista indisponível.' : query.trim() ? 'Nenhum resultado para a busca.' : 'Nenhum registro cadastrado.'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
      {lastPage > 1 && (
        <nav aria-label={`Paginação de ${kind}`} className="flex flex-wrap items-center gap-3">
          <Button variant="outline" size="sm" disabled={loading || page <= 1 || !!listError} onClick={() => changePage(page - 1)}>Anterior</Button>
          <span className="text-sm text-muted-foreground">Página {page} de {lastPage}</span>
          <Button variant="outline" size="sm" disabled={loading || page >= lastPage || !!listError} onClick={() => changePage(page + 1)}>Próxima</Button>
        </nav>
      )}
    </div>
  )
}
