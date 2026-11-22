import { useRef, useState } from 'react'
import { Pencil, Plus, Search } from 'lucide-react'
import type { RemoteBook } from '@/lib/api-data'
import { money } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AdminBookEditor } from './admin-book-editor'
import { AdminListFeedback, AdminPagination, useAdminList } from './admin-list'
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

export function AdminBooks({ showDrafts, busy, setBusy }: {
  showDrafts: boolean
  busy: boolean
  setBusy: (value: boolean) => void
}) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState(showDrafts ? 'draft' : '')
  const [editing, setEditing] = useState<AdminBook | null>(null)
  const [editorRevision, setEditorRevision] = useState(0)
  const [feedback, setFeedback] = useState('')
  const newButton = useRef<HTMLButtonElement>(null)
  const editorTrigger = useRef<HTMLButtonElement>(null)
  const filters = new URLSearchParams()
  if (search.trim()) filters.set('search', search.trim())
  if (status) filters.set('status', status)
  const list = useAdminList<AdminBook>('/books', filters.toString())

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
          <select aria-label="Filtrar livros por status" value={status} onChange={(event) => { list.setPage(1); setStatus(event.target.value) }}>
            <option value="">Todos os status</option>
            {Object.entries(bookStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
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
            setEditing((current) => current && { ...current, coverUrl: book.coverUrl, hasEbook: book.hasEbook, format: book.format })
            list.reload()
          }}
          onDelete={() => {
            close()
            setFeedback('Livro excluído.')
            list.reload()
          }}
        />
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
              <Status value={bookStatuses[book.status]} />,
              <Button type="button" variant="ghost" size="sm" aria-label={`Editar ${book.title}`} disabled={busy || !!editing} onClick={(event) => open(book, event.currentTarget)}>
                <Pencil size={15} aria-hidden /><span className="hidden sm:inline">Editar</span>
              </Button>,
            ],
          }))} empty="Nenhum livro encontrado." />
        </div>
      )}
      <AdminPagination {...list} label="Paginação de livros" />
    </div>
  )
}
