import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { money } from '@/lib/utils'
import { demoCatalog, demoOrders, demoReviews, demoUsers, salesPeriods, salesTotal, type DirectoryEntry } from './demo-admin'
import styles from './admin.module.css'

type Column = { label: string; optional?: boolean; numeric?: boolean }
type RecordDetail = { title: string; fields: [string, string][] }

function RecordsTable({ label, columns, rows }: { label: string; columns: Column[]; rows: ReactNode[][] }) {
  const cellClass = (column: Column) => column.optional ? styles.optionalColumn : column.numeric ? styles.numeric : undefined
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table} aria-label={label}>
        <thead><tr>{columns.map((column) => <th scope="col" key={column.label} className={cellClass(column)}>{column.label}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => (
          <tr key={index}>
            {row.map((cell, column) => (
              <td key={columns[column].label} className={cellClass(columns[column])}>
                {cell}
                {column === 0 && columns.map(({ label, optional }, other) => optional && (
                  <span className={styles.mobileMeta} key={label}><span className="sr-only">{label} </span>{row[other]}</span>
                ))}
              </td>
            ))}
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

const statusTones: Record<string, string> = {
  Pago: styles.success, Publicado: styles.success, Ativo: styles.success, Visível: styles.success,
  Pendente: styles.pending, Rascunho: styles.pending, Inativo: styles.inactive, Estornado: styles.inactive,
}

function Status({ value }: { value: string }) {
  return <span className={`${styles.status} ${statusTones[value]}`}>{value}</span>
}

export function AdminCatalog({ authors, categories, showDrafts }: {
  authors: DirectoryEntry[]
  categories: DirectoryEntry[]
  showDrafts: boolean
}) {
  const [filter, setFilter] = useState(showDrafts ? 'draft' : 'all')
  const rows = demoCatalog
    .filter((book) => filter === 'all' || book.draft)
    .map((book) => [
      book.title,
      authors.find(({ id }) => id === book.authorId)?.name,
      categories.find(({ id }) => id === book.categoryId)?.name,
      money(book.price),
      <Status value={book.draft ? 'Rascunho' : 'Publicado'} />,
    ])
  return (
    <div className="grid gap-4">
      <label className={`${styles.select} justify-self-start`}>
        <select aria-label="Filtrar livros por status" value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">Todos os livros</option><option value="draft">Rascunhos</option>
        </select>
      </label>
      <div className={styles.panel}>
        <RecordsTable label="Livros" columns={[{ label: 'Livro' }, { label: 'Autor' }, { label: 'Categoria', optional: true }, { label: 'Preço', numeric: true }, { label: 'Status' }]} rows={rows} />
      </div>
    </div>
  )
}

export function AdminOrders({ recent, showPending }: { recent?: () => void; showPending?: boolean }) {
  const [filter, setFilter] = useState(showPending ? 'Pendente' : '')
  const [detail, setDetail] = useState<RecordDetail>()
  const dialog = useRef<HTMLDialogElement>(null)
  const orders = recent ? demoOrders.slice(0, 3) : demoOrders.filter((order) => !filter || order.status === filter)
  useLayoutEffect(() => {
    if (detail) dialog.current?.showModal()
  }, [detail])

  function show(order: (typeof demoOrders)[number]) {
    setDetail({
      title: `Pedido #${order.id}`,
      fields: [['Leitor', order.name], ['Data', order.date], ['Livros', order.books], ['Pagamento simulado', order.payment], ['Total', money(order.amount)], ['Status', order.status]],
    })
  }
  return (
    <div className="grid gap-4">
      {!recent && (
        <label className={`${styles.select} justify-self-start`}>
          <select aria-label="Filtrar pedidos por status" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="">Todos os pedidos</option>
            <option>Pago</option><option>Pendente</option><option>Estornado</option>
          </select>
        </label>
      )}
      <section className={styles.panel} aria-label={recent ? 'Pedidos recentes' : 'Lista de pedidos'}>
        {recent && (
          <div className={styles.tableHeading}>
            <h2 className={styles.sectionTitle}>Pedidos recentes</h2>
            <button className={styles.textAction} type="button" onClick={recent}>Ver pedidos</button>
          </div>
        )}
        <RecordsTable
          label={recent ? 'Pedidos recentes' : 'Pedidos'}
          columns={[{ label: 'Pedido' }, { label: 'Leitor' }, { label: 'Data', optional: true }, { label: 'Total', numeric: true }, { label: 'Status' }]}
          rows={orders.map((order) => [
            <button className={styles.textAction} type="button" onClick={() => show(order)}>#{order.id}</button>,
            order.name, order.date, money(order.amount), <Status value={order.status} />,
          ])}
        />
      </section>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="admin-order-detail">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="admin-order-detail" className={styles.sectionTitle}>{detail?.title}</h2>
          <Button type="button" variant="ghost" onClick={() => dialog.current?.close()}>Fechar</Button>
        </div>
        <dl className={styles.fields}>{detail?.fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </dialog>
    </div>
  )
}

export function AdminUsers() {
  return (
    <div className={styles.panel}>
      <RecordsTable label="Usuários" columns={[{ label: 'Nome' }, { label: 'E-mail', optional: true }, { label: 'Função' }, { label: 'Status' }]}
        rows={demoUsers.map((user) => [user.name, user.email, user.role, <Status value={user.status} />])} />
    </div>
  )
}

export function AdminReviews() {
  return (
    <div className={styles.panel}>
      <RecordsTable label="Avaliações" columns={[{ label: 'Livro e comentário' }, { label: 'Leitor', optional: true }, { label: 'Nota' }, { label: 'Status' }]}
        rows={demoReviews.map((review) => [
          <div><div>{review.book}</div><div className="text-xs text-muted-foreground">{review.comment}</div></div>,
          review.reader, review.rating, <Status value="Visível" />,
        ])} />
    </div>
  )
}

export function AdminReports() {
  return (
    <div className={styles.panel}>
      <RecordsTable label="Relatório de vendas simuladas" columns={[{ label: 'Período' }, { label: 'Pedidos pagos', numeric: true }, { label: 'Vendas simuladas', numeric: true }]}
        rows={Object.values(salesPeriods).map((period) => [period.name, period.paid, money(salesTotal(period.values))])} />
    </div>
  )
}
