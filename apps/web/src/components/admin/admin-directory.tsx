'use client'

import { useRef, useState, type FormEvent } from 'react'
import { Pencil, Plus, Search } from 'lucide-react'
import { normalize } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { demoCatalog, type DirectoryEntry, type DirectoryKind } from './demo-admin'
import styles from './admin.module.css'

const directory = {
  autores: { title: 'Autores', create: 'Novo autor', edit: 'Editar autor', notes: 'Biografia', relation: 'authorId' },
  categorias: { title: 'Categorias', create: 'Nova categoria', edit: 'Editar categoria', notes: 'Descrição', relation: 'categoryId' },
} as const

export function AdminDirectory({ kind, entries, onSave }: {
  kind: DirectoryKind
  entries: DirectoryEntry[]
  onSave: (entry: DirectoryEntry) => void
}) {
  const labels = directory[kind]
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<DirectoryEntry | null>(null)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const focusReturn = useRef<HTMLButtonElement>(null)
  const results = entries
    .filter((entry) => normalize(entry.name).includes(normalize(query)))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

  function open(entry: DirectoryEntry, trigger: HTMLButtonElement) {
    setError('')
    setFeedback('')
    focusReturn.current = trigger
    setEditing(entry)
  }

  function close() {
    setEditing(null)
    focusReturn.current?.focus()
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing) return
    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name')).trim()
    if (!name) {
      setError('Informe um nome.')
      return
    }
    if (entries.some((entry) => entry.id !== editing.id && normalize(entry.name) === normalize(name))) {
      setError('Já existe um registro com esse nome.')
      return
    }
    onSave({ ...editing, name, description: String(fields.get('description')).trim() })
    setFeedback(editing.id ? 'Alteração salva na demonstração.' : 'Cadastro incluído na demonstração.')
    close()
    setQuery('')
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-3.5 left-3 text-muted-foreground" size={16} aria-hidden />
          <Input
            type="search"
            className="pl-9 text-sm"
            aria-label={`Buscar ${labels.title.toLocaleLowerCase('pt-BR')}`}
            placeholder={`Buscar ${labels.title.toLocaleLowerCase('pt-BR')}`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <Button type="button" onClick={(event) => open({ id: 0, name: '', description: '' }, event.currentTarget)}>
          <Plus size={17} aria-hidden /> {labels.create}
        </Button>
      </div>
      {editing && (
        <form key={editing.id} className={`${styles.panel} grid max-w-2xl gap-4 p-5`} onSubmit={save} onInput={() => setError('')}>
          <h2 className={styles.sectionTitle}>{editing.id ? labels.edit : labels.create}</h2>
          <label className="grid gap-1 text-sm">
            Nome
            <Input autoFocus name="name" maxLength={255} defaultValue={editing.name} required />
          </label>
          <label className="grid gap-1 text-sm">
            {labels.notes}
            <textarea name="description" rows={3} defaultValue={editing.description} className="rounded-lg border border-input bg-background px-3 py-2" />
          </label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Salvar</Button>
            <Button type="button" variant="ghost" onClick={close}>Cancelar</Button>
          </div>
        </form>
      )}
      {feedback && <p role="status" className="text-sm text-muted-foreground">{feedback}</p>}
      <div className={`${styles.panel} ${styles.tableScroll}`}>
        <table className={styles.table} aria-label={labels.title}>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col" className={styles.optionalColumn}>{labels.notes}</th>
              <th scope="col" className="whitespace-nowrap">Livros</th>
              <th scope="col"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            {results.map((entry) => (
              <tr key={entry.id}>
                <td><span>{entry.name}</span>{entry.description && <span className={styles.mobileMeta}>{entry.description}</span>}</td>
                <td className={`${styles.optionalColumn} max-w-sm break-words text-muted-foreground`}>{entry.description || '—'}</td>
                <td className="tabular-nums">{demoCatalog.filter((book) => book[labels.relation] === entry.id).length}</td>
                <td className="text-right">
                  <Button variant="ghost" size="sm" aria-label={`Editar ${entry.name}`} onClick={(event) => open(entry, event.currentTarget)}>
                    <Pencil size={15} aria-hidden /> <span className="hidden sm:inline">Editar</span>
                  </Button>
                </td>
              </tr>
            ))}
            {!results.length && <tr><td colSpan={4} className="text-muted-foreground">Nenhum resultado para a busca.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
