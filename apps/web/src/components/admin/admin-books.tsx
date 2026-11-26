import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { api } from '@/lib/api-client'
import { Pencil, Plus, Search } from 'lucide-react'
import type { RemoteBook } from '@/lib/api-data'
import { money } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AdminBookEditor } from './admin-book-editor'
import { AdminListFeedback, AdminPagination, adminError, useAdminList } from './admin-list'
import { RecordsTable, Status } from './admin-records'
import styles from './admin.module.css'

export type BookStatus = 'draft' | 'published' | 'unavailable'
export type AdminBook = Omit<RemoteBook, 'format' | 'language' | 'publisher'> & {
  isbn: string | null
  subtitle: string | null
  language: string
  publisher: string
  format: 'pdf' | 'epub' | null
  status: BookStatus
  accessBlockReason?: string | null
  authorIds: number[]
  categoryIds: number[]
}

export const bookStatuses: Record<BookStatus, string> = {
  draft: 'Rascunho',
  published: 'Publicado',
  unavailable: 'Indisponível',
}

const newBook: AdminBook = {
  id: 0, isbn: null, title: '', subtitle: null, synopsis: '', language: 'pt-BR',
  pageCount: 0, publicationYear: 0, publisher: '', format: null, status: 'draft',
  price: 0, promoPrice: null, coverUrl: null, hasEbook: false, authorIds: [], categoryIds: [],
}

type AvailabilityAction = 'restore' | 'block-access' | 'unblock-access'

const availabilityActions = {
  restore: {
    label: 'Restaurar como indisponível',
    description: 'O cadastro volta ao painel como indisponível. As licenças, o histórico e o estado de acesso são preservados.',
    done: 'Livro restaurado como indisponível.',
  },
  'block-access': {
    label: 'Bloquear acesso',
    description: 'O livro sai da loja. Quem já comprou mantém a compra e o progresso, com a leitura e o download suspensos.',
    done: 'Acesso ao livro bloqueado.',
  },
  'unblock-access': {
    label: 'Liberar acesso',
    description: 'Quem tem licença ativa poderá abrir e baixar o livro novamente. Para voltar a vender, publique o livro no catálogo.',
    done: 'Acesso ao livro liberado.',
  },
}

export function AdminBooks({ showDrafts, mayBlockAccess, busy, setBusy }: {
  showDrafts: boolean
  mayBlockAccess: boolean
  busy: boolean
  setBusy: (value: boolean) => void
}) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState(showDrafts ? 'draft' : '')
  const [editing, setEditing] = useState<AdminBook | null>(null)
  const [availability, setAvailability] = useState<{ book: AdminBook; action: AvailabilityAction }>()
  const [availabilityError, setAvailabilityError] = useState('')
  const availabilityDialog = useRef<HTMLDialogElement>(null)
  const filterSelect = useRef<HTMLSelectElement>(null)
  const [editorRevision, setEditorRevision] = useState(0)
  const [feedback, setFeedback] = useState('')
  const newButton = useRef<HTMLButtonElement>(null)
  const editorTrigger = useRef<HTMLButtonElement>(null)
  const filters = new URLSearchParams()
  if (search.trim()) filters.set('search', search.trim())
  const deleted = status === 'deleted'
  if (deleted) filters.set('deleted', 'true')
  else if (status) filters.set('status', status)
  const list = useAdminList<AdminBook>('/books', filters.toString())

  useLayoutEffect(() => {
    if (availability && !availabilityDialog.current?.open) availabilityDialog.current?.showModal()
  }, [availability])

  function openAvailability(book: AdminBook, action: AvailabilityAction) {
    setFeedback('')
    setAvailabilityError('')
    setAvailability({ book, action })
  }

  async function saveAvailability(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!availability || busy) return
    const { action, book } = availability
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim()
    if (action === 'block-access' && !reason) {
      setAvailabilityError('Informe o motivo do bloqueio.')
      return
    }
    setBusy(true)
    setAvailabilityError('')
    try {
      await api(`/books/${book.id}/${action}`, {
        method: 'POST',
        ...(action === 'block-access' && { json: { reason } }),
      })
      availabilityDialog.current?.close()
      setFeedback(availabilityActions[action].done)
      list.reload()
      requestAnimationFrame(() => filterSelect.current?.focus())
    } catch (cause) {
      setAvailabilityError(adminError(cause, 'Não foi possível atualizar a disponibilidade do livro.'))
    } finally {
      setBusy(false)
    }
  }

  function open(book: AdminBook, trigger: HTMLButtonElement) {
    setFeedback('')
    editorTrigger.current = trigger
    setEditing(book)
  }

  function close() {
    setEditing(null)
    requestAnimationFrame(() => {
      const trigger = editorTrigger.current
      if (trigger?.isConnected && !trigger.disabled) trigger.focus()
      else newButton.current?.focus()
    })
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-3.5 left-3 text-muted-foreground" size={16} aria-hidden />
          <Input type="search" aria-label="Buscar por título, subtítulo ou ISBN" placeholder="Título, subtítulo ou ISBN"
            className="pl-9 text-sm" value={search} maxLength={255} onChange={(event) => { list.setPage(1); setSearch(event.target.value) }} />
        </label>
        <label className={styles.select}>
          <select ref={filterSelect} aria-label="Filtrar livros por status" value={status} onChange={(event) => { list.setPage(1); setStatus(event.target.value) }}>
            <option value="">Todos os status</option>
            {Object.entries(bookStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            <option value="deleted">Excluídos</option>
          </select>
        </label>
        <Button ref={newButton} type="button" className="sm:ml-auto" disabled={busy || !!editing} onClick={(event) => open(newBook, event.currentTarget)}>
          <Plus size={17} aria-hidden /> Novo livro
        </Button>
      </div>

      {feedback && <p role="status" className="text-sm text-muted-foreground">{feedback}</p>}
      {editing && (
        <AdminBookEditor key={`${editing.id}:${editorRevision}`} book={editing} busy={busy} setBusy={setBusy} close={close}
          onSave={(book) => {
            setFeedback(editing.id ? 'Livro salvo.' : 'Rascunho criado. Agora você pode enviar os arquivos.')
            setEditing(book)
            setEditorRevision((previous) => previous + 1)
            if (!editing.id) {
              list.setPage(1)
              setSearch('')
              if (status !== 'draft') setStatus('')
            }
            list.reload()
          }}
          onMedia={(book) => {
            setEditing((current) => current && {
              ...current, coverUrl: book.coverUrl, hasEbook: book.hasEbook,
              format: book.format, pageCount: book.pageCount,
            })
            list.reload()
          }}
          onDelete={() => {
            close()
            setFeedback('Livro excluído.')
            list.reload()
          }}
        />
      )}

      {availability && (
        <dialog ref={availabilityDialog} className={styles.dialog}
          aria-labelledby="book-availability-title" aria-describedby="book-availability-description"
          onCancel={(event) => { if (busy) event.preventDefault() }} onClose={() => setAvailability(undefined)}>
          <form className="grid gap-3" onSubmit={saveAvailability}>
            <h2 id="book-availability-title" className={styles.sectionTitle}>
              {availabilityActions[availability.action].label}
            </h2>
            <p className="break-words text-sm font-medium">{availability.book.title}</p>
            <p id="book-availability-description" className="text-sm text-muted-foreground">
              {availabilityActions[availability.action].description}
            </p>
            {availability.action === 'block-access' && (
              <label className="grid gap-1 text-sm">
                Motivo do bloqueio
                <textarea className="w-full rounded-md border bg-background p-2" name="reason"
                  rows={3} maxLength={500} required disabled={busy} />
              </label>
            )}
            {availability.action === 'unblock-access' && (
              <p className="break-words text-sm text-muted-foreground">
                Motivo do bloqueio original — {availability.book.accessBlockReason}
              </p>
            )}
            {availabilityError && <p className="text-sm text-destructive" role="alert">{availabilityError}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="ghost" disabled={busy} onClick={() => availabilityDialog.current?.close()}>
                Cancelar
              </Button>
              <Button type="submit" variant={availability.action === 'block-access' ? 'destructive' : 'default'} disabled={busy}>
                {busy ? 'Aguarde…' : 'Confirmar'}
              </Button>
            </div>
          </form>
        </dialog>
      )}

      <AdminListFeedback {...list} />
      {!list.loading && !list.error && (
        <div className={styles.panel}>
          <RecordsTable label="Livros" columns={[
            { label: 'Livro' }, { label: 'Autores', optional: true }, { label: 'Categorias', optional: true },
            { label: 'Preço', numeric: true }, { label: 'Status' }, { label: 'Ações', hidden: true },
          ]} rows={list.rows.map((book) => ({
            id: book.id,
            cells: [
              book.title,
              book.authors?.map(({ name }) => name).join(', ') || '—',
              book.categories?.map(({ name }) => name).join(', ') || '—',
              money(Math.round((book.promoPrice ?? book.price) * 100)),
              <div className="flex flex-wrap gap-1">
                <Status value={deleted ? 'Excluído' : bookStatuses[book.status]} />
                {book.accessBlockReason && <Status value="Acesso suspenso" />}
              </div>,
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {deleted ? (
                  <Button type="button" variant="ghost" size="sm" disabled={busy || !!editing}
                    onClick={() => openAvailability(book, 'restore')}>Restaurar</Button>
                ) : (
                  <Button type="button" variant="ghost" size="sm" aria-label={`Editar ${book.title}`}
                    disabled={busy || !!editing} onClick={(event) => open(book, event.currentTarget)}>
                    <Pencil size={15} aria-hidden /><span className="hidden sm:inline">Editar</span>
                  </Button>
                )}
                {mayBlockAccess && (
                  <Button type="button" variant="ghost" size="sm" disabled={busy || !!editing}
                    onClick={() => openAvailability(book, book.accessBlockReason ? 'unblock-access' : 'block-access')}>
                    {book.accessBlockReason ? 'Liberar acesso' : 'Bloquear acesso'}
                  </Button>
                )}
              </div>,
            ],
          }))} empty={deleted ? 'Nenhum livro excluído encontrado.' : 'Nenhum livro encontrado.'} />
        </div>
      )}
      <AdminPagination {...list} label="Paginação de livros" />
    </div>
  )
}
