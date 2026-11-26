import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Search } from 'lucide-react'
import { api } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AdminListFeedback, AdminPagination, adminError, useAdminList } from './admin-list'
import { AdminPicker, type SelectedRecord } from './admin-picker'
import { RecordsTable, Status, RecordIdentity, commerceBookStatus, type CommerceAccount, type CommerceBook } from './admin-records'
import styles from './admin.module.css'

const roleLabels = {
  admin: 'Administrador',
  editor: 'Editor',
  support: 'Atendimento',
  reader: 'Leitor',
}

type ManagedUser = {
  id: number
  fullName: string | null
  email: string
  role: keyof typeof roleLabels
  isActive: boolean
}

const newUser: ManagedUser = { id: 0, fullName: '', email: '', role: 'reader', isActive: true }
type MutationProps = { busy: boolean; setBusy: (value: boolean) => void }

export function AdminUsers({ currentUserId, busy, setBusy }: MutationProps & { currentUserId: number }) {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [active, setActive] = useState('')
  const [editing, setEditing] = useState<ManagedUser>()
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const filters = new URLSearchParams()
  if (search.trim()) filters.set('search', search.trim())
  if (role) filters.set('role', role)
  if (active) filters.set('isActive', active)
  const list = useAdminList<ManagedUser>('/users', filters.toString())

  function open(user: ManagedUser) {
    setError('')
    setFeedback('')
    setEditing(user)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing || busy) return
    setError('')
    const form = new FormData(event.currentTarget)
    const changes: Record<string, string | boolean> = {}
    const fullName = String(form.get('fullName') ?? '').trim()
    const email = String(form.get('email') ?? '').trim()
    const accountRole = String(form.get('role') ?? editing.role)
    const isActive = form.has('isActive') ? form.get('isActive') === 'true' : editing.isActive
    if (!fullName && (!editing.id || editing.fullName?.trim())) {
      setError('Informe o nome completo.')
      return
    }
    if (!editing.id) {
      const password = String(form.get('password') ?? '')
      const passwordConfirmation = String(form.get('passwordConfirmation') ?? '')
      if (password !== passwordConfirmation) {
        setError('A confirmação precisa ser igual à senha.')
        return
      }
      Object.assign(changes, { fullName, email, role: accountRole, isActive, password, passwordConfirmation })
    } else {
      if (fullName && fullName !== editing.fullName) changes.fullName = fullName
      if (email !== editing.email) changes.email = email
      if (accountRole !== editing.role) changes.role = accountRole
      if (isActive !== editing.isActive) changes.isActive = isActive
      if (!Object.keys(changes).length) {
        setEditing(undefined)
        return
      }
      if (editing.isActive && !isActive && !window.confirm(`Inativar ${editing.fullName || editing.email}?`)) return
    }
    setBusy(true)
    try {
      await api(editing.id ? `/users/${editing.id}` : '/users', { method: editing.id ? 'PATCH' : 'POST', json: changes })
      setFeedback(editing.id ? 'Usuário atualizado.' : 'Usuário cadastrado.')
      setEditing(undefined)
      list.reload()
    } catch (cause) {
      setError(adminError(cause, 'Não foi possível salvar o usuário.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative w-full max-w-xs">
          <Search size={16} className="pointer-events-none absolute top-3.5 left-3 text-muted-foreground" aria-hidden />
          <Input type="search" className="pl-9 text-sm" aria-label="Buscar usuários" placeholder="Nome ou e-mail"
            maxLength={255} value={search} onChange={(event) => { list.setPage(1); setSearch(event.target.value) }} />
        </label>
        <label className={styles.select}>
          <select aria-label="Filtrar usuários por perfil" value={role} onChange={(event) => { list.setPage(1); setRole(event.target.value) }}>
            <option value="">Todos os perfis</option>
            {Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className={styles.select}>
          <select aria-label="Filtrar usuários por situação" value={active} onChange={(event) => { list.setPage(1); setActive(event.target.value) }}>
            <option value="">Ativos e inativos</option><option value="true">Ativos</option><option value="false">Inativos</option>
          </select>
        </label>
        <Button type="button" className="sm:ml-auto" disabled={busy || !!editing} onClick={() => open(newUser)}>
          <Plus size={16} aria-hidden /> Novo usuário
        </Button>
      </div>
      {feedback && <p role="status" className="text-sm text-muted-foreground">{feedback}</p>}
      {editing && (
        <form key={editing.id} className={`${styles.panel} grid max-w-3xl gap-4 p-4 sm:p-5`} onSubmit={save}>
          <h2 className={styles.sectionTitle}>{editing.id ? 'Editar usuário' : 'Novo usuário'}</h2>
          <fieldset disabled={busy} className="grid min-w-0 gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">
              Nome completo<Input name="fullName" autoFocus required={!editing.id || Boolean(editing.fullName?.trim())}
                maxLength={255} defaultValue={editing.fullName ?? ''} />
            </label>
            <label className="grid gap-1 text-sm">
              E-mail<Input name="email" type="email" required maxLength={254} defaultValue={editing.email} />
            </label>
            <label className="grid gap-1 text-sm">
              Perfil de acesso
              <select name="role" aria-label="Perfil de acesso" defaultValue={editing.role} disabled={editing.id === currentUserId}>
                {Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Situação
              <select name="isActive" aria-label="Situação da conta" defaultValue={String(editing.isActive)} disabled={editing.id === currentUserId}>
                <option value="true">Ativo</option><option value="false">Inativo</option>
              </select>
            </label>
            {!editing.id && (
              <>
                <label className="grid gap-1 text-sm">
                  Senha<Input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={32} />
                </label>
                <label className="grid gap-1 text-sm">
                  Confirmar senha<Input name="passwordConfirmation" type="password" autoComplete="new-password" required minLength={8} maxLength={32} />
                </label>
              </>
            )}
          </fieldset>
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar usuário'}</Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setEditing(undefined)}>Cancelar</Button>
          </div>
        </form>
      )}
      <AdminListFeedback {...list} />
      {!list.loading && !list.error && (
        <div className={styles.panel}>
          <RecordsTable label="Usuários" columns={[
            { label: 'Nome' }, { label: 'E-mail', optional: true }, { label: 'Perfil' },
            { label: 'Situação' }, { label: 'Ações', hidden: true },
          ]} rows={list.rows.map((user) => ({
            id: user.id,
            cells: [
              user.fullName || user.email, user.email, roleLabels[user.role],
              <Status value={user.isActive ? 'Ativo' : 'Inativo'} />,
              <Button type="button" variant="ghost" size="sm" aria-label={`Editar ${user.fullName || user.email}`}
                disabled={busy || !!editing} onClick={() => open(user)}>
                <Pencil size={15} aria-hidden /><span className="hidden sm:inline">Editar</span>
              </Button>,
            ],
          }))} empty="Nenhum usuário encontrado." />
        </div>
      )}
      <AdminPagination {...list} label="Paginação de usuários" />
    </div>
  )
}

type License = {
  id: number
  userId: number
  bookId: number
  origin: 'purchase' | 'courtesy'
  orderId: number | null
  status: 'active' | 'revoked'
  grantedAt: string
  account?: CommerceAccount | null
  book?: CommerceBook | null
}
type PublishedBook = { id: number; title: string }
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })

export function AdminLicenses({ mayGrant, busy, setBusy, onOrder }: MutationProps & {
  mayGrant: boolean
  onOrder: (id: number) => void
}) {
  const [filter, setFilter] = useState('')
  const [creating, setCreating] = useState(false)
  const [person, setPerson] = useState<SelectedRecord | null>(null)
  const [book, setBook] = useState<SelectedRecord | null>(null)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const filters = filter ? new URLSearchParams({ status: filter }).toString() : ''
  const list = useAdminList<License>('/licenses', filters)

  async function change(path: string, success: string, json?: { userId: number; bookId: number }) {
    if (busy || !mayGrant) return
    setFeedback('')
    setError('')
    setBusy(true)
    try {
      await api(path, { method: 'POST', ...(json ? { json } : {}) })
      if (json) {
        setCreating(false)
        setPerson(null)
        setBook(null)
      }
      setFeedback(success)
      list.reload()
    } catch (cause) {
      setError(adminError(cause, 'Não foi possível atualizar a licença.'))
    } finally {
      setBusy(false)
    }
  }

  function grant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (person && book) void change('/licenses/courtesy', 'Cortesia concedida.', { userId: person.id, bookId: book.id })
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className={styles.select}>
          <select aria-label="Filtrar licenças por status" value={filter} onChange={(event) => { list.setPage(1); setFilter(event.target.value) }}>
            <option value="">Todas as licenças</option><option value="active">Ativas</option><option value="revoked">Revogadas</option>
          </select>
        </label>
        {mayGrant && <Button type="button" disabled={busy || creating} onClick={() => { setError(''); setFeedback(''); setCreating(true) }}>
          <Plus size={16} aria-hidden /> Conceder cortesia
        </Button>}
      </div>
      {creating && (
        <form className={`${styles.panel} grid max-w-3xl gap-4 p-4 sm:p-5`} onSubmit={grant}>
          <h2 className={styles.sectionTitle}>Conceder cortesia</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminPicker<ManagedUser> label="Selecionar leitor" endpoint="/users" fixedFilters="role=reader&isActive=true"
              displayName={(user) => `${user.fullName || user.email} (#${user.id})`}
              value={person} onChange={setPerson} disabled={busy} />
            <AdminPicker<PublishedBook> label="Selecionar livro" endpoint="/catalog/books"
              displayName={(item) => item.title} value={book} onChange={setBook} disabled={busy} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy || !person || !book}>{busy ? 'Concedendo…' : 'Confirmar cortesia'}</Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => { setCreating(false); setPerson(null); setBook(null); setError('') }}>Cancelar</Button>
          </div>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {feedback && <p role="status" className="text-sm text-muted-foreground">{feedback}</p>}
      <AdminListFeedback {...list} />
      {!list.loading && !list.error && (
        <div className={styles.panel}>
          <RecordsTable label="Licenças" columns={[
            { label: 'Livro' }, { label: 'Conta' }, { label: 'Origem', optional: true },
            { label: 'Concedida em', optional: true }, { label: 'Status' }, { label: 'Ações', hidden: true },
          ]} rows={list.rows.map((license) => ({
            id: license.id,
            cells: [
              <RecordIdentity kind="Livro" id={license.bookId} name={license.book?.title}
                status={license.book ? commerceBookStatus[license.book.status] : undefined} />,
              <RecordIdentity kind="Conta" id={license.userId} name={license.account?.name}
                status={license.account ? (license.account.active ? 'Conta ativa' : 'Conta inativa') : undefined} />,
              license.origin === 'purchase' ? `Pedido #${license.orderId}` : 'Cortesia',
              date.format(new Date(license.grantedAt)),
              <Status value={license.status === 'active' ? 'Ativa' : 'Revogada'} />,
              license.origin === 'purchase' && license.orderId !== null ? (
                <Button type="button" variant="outline" size="sm" disabled={busy || creating} onClick={() => {
                  if (license.orderId !== null) onOrder(license.orderId)
                }}>Ver pedido</Button>
              ) : mayGrant && license.origin === 'courtesy' && license.status === 'active' ? (
                <Button type="button" variant="destructive" size="sm" disabled={busy || creating} onClick={() => {
                  if (window.confirm('Revogar esta cortesia? O leitor perderá o acesso ao livro.'))
                    void change(`/licenses/${license.id}/revoke`, 'Cortesia revogada.')
                }}>Revogar cortesia</Button>
              ) : null,
            ],
          }))} empty="Nenhuma licença encontrada." />
        </div>
      )}
      <AdminPagination {...list} label="Paginação de licenças" />
    </div>
  )
}
