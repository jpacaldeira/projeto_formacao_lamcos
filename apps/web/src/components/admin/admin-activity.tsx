import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { api, payload } from '@/lib/api-client'
import type { RemoteOrder, RemoteReview } from '@/lib/api-data'
import { money } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { AdminListFeedback, AdminPagination, adminError, useAdminList } from './admin-list'
import { RecordsTable, Status, RecordIdentity, commerceBookStatus, type CommerceAccount, type CommerceBook } from './admin-records'
import styles from './admin.module.css'

type AdminOrder = Omit<RemoteOrder, 'items'> & {
  userId: number
  account?: CommerceAccount | null
  refundReason: string | null
  items: (RemoteOrder['items'][number] & { book?: CommerceBook | null })[]
}
type AdminReview = RemoteReview & {
  bookId: number
  userId: number
  moderationStatus: 'visible' | 'hidden'
  hiddenReason: string | null
}

const orderStatuses: Record<string, string> = {
  pending: 'Pendente', paid: 'Pago', refused: 'Recusado', cancelled: 'Cancelado', refunded: 'Reembolsado',
}
const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const orderDate = (order: AdminOrder) => dateFormat.format(new Date(order.createdAt))
const orderTotal = (order: AdminOrder) => money(Math.round(order.totalAmount * 100))

type MutationProps = { busy: boolean; setBusy: (value: boolean) => void }

export function AdminOrders({ recent, showPending, orderId, busy, setBusy, onChange }: MutationProps & {
  recent?: () => void
  showPending?: boolean
  orderId?: number
  onChange?: () => void
}) {
  const [filter, setFilter] = useState(showPending ? 'pending' : '')
  const filters = filter ? new URLSearchParams({ status: filter }).toString() : ''
  const list = useAdminList<AdminOrder>('/orders', filters, recent ? 3 : 20)
  const [detail, setDetail] = useState<AdminOrder>()
  const [opening, setOpening] = useState(orderId !== undefined)
  const [openError, setOpenError] = useState('')
  const [refunding, setRefunding] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    if (detail && !dialog.current?.open) dialog.current?.showModal()
  }, [detail])

  useEffect(() => {
    if (orderId === undefined) return
    const controller = new AbortController()
    api('/orders/' + orderId, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setDetail(payload<AdminOrder>(result))
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setOpenError(adminError(cause, 'Não foi possível abrir o pedido.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setOpening(false)
      })
    return () => controller.abort()
  }, [orderId])

  function openOrder(order: AdminOrder) {
    setRefunding(false)
    setError('')
    setFeedback('')
    setDetail(order)
  }

  async function change(action: 'cancel' | 'refund', reason?: string) {
    if (!detail || busy) return
    setError('')
    setFeedback('')
    setBusy(true)
    try {
      const result = await api(`/orders/${detail.id}/${action}`, {
        method: 'POST',
        ...(action === 'refund' ? { json: { reason } } : {}),
      })
      setDetail(payload<AdminOrder>(result))
      setRefunding(false)
      setFeedback(action === 'refund' ? 'Pedido reembolsado.' : 'Pedido cancelado.')
      list.reload()
      onChange?.()
    } catch (cause) {
      setError(adminError(cause, 'Não foi possível atualizar o pedido.'))
    } finally {
      setBusy(false)
    }
  }

  function refund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim()
    if (!reason) {
      setError('Informe o motivo do reembolso.')
      return
    }
    void change('refund', reason)
  }

  return (
    <div className="grid gap-4">
      {!recent && (
        <label className={`${styles.select} justify-self-start`}>
          <select aria-label="Filtrar pedidos por status" value={filter} onChange={(event) => { list.setPage(1); setFilter(event.target.value) }}>
            <option value="">Todos os pedidos</option>
            {Object.entries(orderStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      )}
      {opening && <p role="status" className="text-sm text-muted-foreground">Abrindo pedido…</p>}
      {openError && <p role="alert" className="text-sm text-destructive">{openError}</p>}
      <section className={styles.panel} aria-label={recent ? 'Pedidos recentes' : 'Lista de pedidos'}>
        {recent && (
          <div className={styles.tableHeading}>
            <h2 className={styles.sectionTitle}>Pedidos recentes</h2>
            <button className={styles.textAction} type="button" onClick={recent}>Ver pedidos</button>
          </div>
        )}
        {(list.loading || list.error) && <div className="p-4"><AdminListFeedback {...list} /></div>}
        {!list.loading && !list.error && (
          <RecordsTable label={recent ? 'Pedidos recentes' : 'Pedidos'} columns={[
            { label: 'Pedido' }, { label: 'Conta', optional: Boolean(recent) }, { label: 'Data', optional: true },
            { label: 'Total', numeric: true }, { label: 'Status' },
          ]} rows={list.rows.map((order) => ({
            id: order.id,
            cells: [
              <button className={styles.textAction} type="button" disabled={opening || busy} onClick={() => openOrder(order)}>{order.orderNumber}</button>,
              recent ? order.account?.name || `#${order.userId}` :
                <RecordIdentity kind="Conta" id={order.userId} name={order.account?.name}
                  status={order.account ? (order.account.active ? 'Conta ativa' : 'Conta inativa') : undefined} />,
              orderDate(order), orderTotal(order), <Status value={orderStatuses[order.status] ?? order.status} />,
            ],
          }))} empty="Nenhum pedido encontrado." />
        )}
      </section>
      {!recent && <AdminPagination {...list} label="Paginação de pedidos" />}
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="admin-order-detail"
        onCancel={(event) => { if (busy) event.preventDefault() }} onClose={() => setDetail(undefined)}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="admin-order-detail" className={styles.sectionTitle}>{detail?.orderNumber}</h2>
          <Button type="button" variant="ghost" onClick={() => dialog.current?.close()} disabled={busy}>Fechar</Button>
        </div>
        {detail && (
          <>
            <dl className={styles.fields}>
              <div><dt>Conta</dt><dd>
                <RecordIdentity kind="Conta" id={detail.userId} name={detail.account?.name}
                  status={detail.account ? (detail.account.active ? 'Conta ativa' : 'Conta inativa') : undefined} />
              </dd></div>
              <div><dt>Data</dt><dd>{orderDate(detail)}</dd></div>
              <div><dt>Status</dt><dd>{orderStatuses[detail.status] ?? detail.status}</dd></div>
              <div><dt>Total</dt><dd>{orderTotal(detail)}</dd></div>
              <div><dt>Pagamento</dt><dd>{detail.paymentMethod === 'pix' ? 'Pix' : 'Cartão'}</dd></div>
              {detail.refundReason && <div><dt>Motivo do reembolso</dt><dd className="break-words">{detail.refundReason}</dd></div>}
            </dl>
            {detail.payments.length > 1 && <p className="my-2 text-sm">Parcelas: {detail.payments.map(money).join(' + ')}</p>}
            <h3 className={`${styles.sectionTitle} mt-3`}>Livros do pedido</h3>
            <ul className="mt-2 grid gap-1 text-sm">
              {detail.items.map(({ bookId, unitPrice, book }) => (
                <li key={bookId} className="flex items-start justify-between gap-2">
                  <RecordIdentity kind="Livro" id={bookId} name={book?.title}
                    status={book ? commerceBookStatus[book.status] : undefined} />
                  <span className="shrink-0">{money(Math.round(unitPrice * 100))}</span>
                </li>
              ))}
            </ul>
            {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
            {feedback && <p role="status" className="mt-3 text-sm text-muted-foreground">{feedback}</p>}
            {detail.status === 'pending' && (
              <Button type="button" variant="destructive" className="mt-4" disabled={busy} onClick={() => {
                if (window.confirm(`Cancelar o pedido ${detail.orderNumber}?`)) void change('cancel')
              }}>Cancelar pedido</Button>
            )}
            {detail.status === 'paid' && !refunding && (
              <Button type="button" variant="outline" className="mt-4" disabled={busy} onClick={() => setRefunding(true)}>
                Reembolsar pedido
              </Button>
            )}
            {detail.status === 'paid' && refunding && (
              <form className="mt-4 grid gap-3 border-t border-border pt-4" onSubmit={refund}>
                <p className="text-sm text-muted-foreground">O reembolso revoga as licenças concedidas por este pedido.</p>
                <label className="grid gap-1 text-sm">
                  Motivo do reembolso
                  <textarea name="reason" autoFocus required rows={3} maxLength={2000} disabled={busy} />
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" variant="destructive" disabled={busy}>{busy ? 'Reembolsando…' : 'Confirmar reembolso'}</Button>
                  <Button type="button" variant="ghost" disabled={busy} onClick={() => { setRefunding(false); setError('') }}>Voltar</Button>
                </div>
              </form>
            )}
          </>
        )}
      </dialog>
    </div>
  )
}

export function AdminReviews({ busy, setBusy, showHidden }: MutationProps & { showHidden?: boolean }) {
  const [filter, setFilter] = useState(showHidden ? 'hidden' : '')
  const filters = filter ? new URLSearchParams({ moderationStatus: filter }).toString() : ''
  const list = useAdminList<AdminReview>('/reviews', filters)
  const [editing, setEditing] = useState<AdminReview>()
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  async function moderate(review: AdminReview, reason?: string) {
    const hide = review.moderationStatus === 'visible'
    if (busy) return
    setError('')
    setFeedback('')
    if (hide && !reason) {
      setError('Informe o motivo para ocultar a avaliação.')
      return
    }
    setBusy(true)
    try {
      await api(`/reviews/${review.id}/${hide ? 'hide' : 'restore'}`, {
        method: 'POST',
        ...(hide ? { json: { reason } } : {}),
      })
      setEditing(undefined)
      setFeedback(hide ? 'Avaliação ocultada.' : 'Avaliação restaurada.')
      list.reload()
    } catch (cause) {
      setError(adminError(cause, 'Não foi possível atualizar a avaliação.'))
    } finally {
      setBusy(false)
    }
  }

  function hide(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (editing) void moderate(editing, String(new FormData(event.currentTarget).get('reason') ?? '').trim())
  }

  return (
    <div className="grid gap-4">
      <label className={`${styles.select} justify-self-start`}>
        <select aria-label="Filtrar avaliações por status" value={filter} disabled={busy}
          onChange={(event) => { list.setPage(1); setFilter(event.target.value) }}>
          <option value="">Todas as avaliações</option><option value="visible">Visíveis</option><option value="hidden">Ocultas</option>
        </select>
      </label>
      {feedback && <p role="status" className="text-sm text-muted-foreground">{feedback}</p>}
      {editing ? (
        <form className={`${styles.panel} grid max-w-2xl gap-3 p-4`} onSubmit={hide}>
          <h2 className={styles.sectionTitle}>Ocultar avaliação do livro #{editing.bookId}</h2>
          {editing.comment && <p className="break-all text-sm text-muted-foreground">{editing.comment}</p>}
          <label className="grid gap-1 text-sm">
            Motivo
            <textarea name="reason" autoFocus required rows={3} maxLength={2000} disabled={busy} />
          </label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Confirmar ocultação'}</Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => { setEditing(undefined); setError('') }}>Cancelar</Button>
          </div>
        </form>
      ) : error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <AdminListFeedback {...list} />
      {!list.loading && !list.error && (
        <div className={styles.panel}>
          <RecordsTable label="Avaliações" columns={[
            { label: 'Livro e comentário' }, { label: 'Conta', optional: true }, { label: 'Nota', numeric: true },
            { label: 'Status' }, { label: 'Ações', hidden: true },
          ]} rows={list.rows.map((review) => ({
            id: review.id,
            cells: [
              <div>
                Livro #{review.bookId}
                {review.comment && <p className="text-sm text-muted-foreground">{review.comment}</p>}
                {review.hiddenReason && <p className="text-xs text-muted-foreground">Motivo da ocultação: {review.hiddenReason}</p>}
              </div>,
              `#${review.userId}`, `${review.rating}/5`, <Status value={review.moderationStatus === 'visible' ? 'Visível' : 'Oculta'} />,
              review.moderationStatus === 'visible'
                ? <Button type="button" variant="ghost" size="sm" disabled={busy || !!editing}
                    onClick={() => { setError(''); setFeedback(''); setEditing(review) }}>Ocultar</Button>
                : <Button type="button" variant="ghost" size="sm" disabled={busy || !!editing} onClick={() => moderate(review)}>Restaurar</Button>,
            ],
          }))} empty="Nenhuma avaliação encontrada." />
        </div>
      )}
      <AdminPagination {...list} disabled={busy || !!editing} label="Paginação de avaliações" />
    </div>
  )
}
