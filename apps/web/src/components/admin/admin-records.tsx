import type { ReactNode } from 'react'
import { money } from '@/lib/utils'
import { demoUsers, salesPeriods, salesTotal } from './demo-admin'
import styles from './admin.module.css'

type Column = { label: string; optional?: boolean; numeric?: boolean; hidden?: boolean }
type Row = { id: string | number; cells: ReactNode[] }

export function RecordsTable({ label, columns, rows, empty }: {
  label: string
  columns: Column[]
  rows: Row[]
  empty?: string
}) {
  const cellClass = (column: Column) => column.optional ? styles.optionalColumn : column.numeric ? styles.numeric : undefined
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table} aria-label={label}>
        <thead>
          <tr>{columns.map((column) => (
            <th scope="col" key={column.label} className={cellClass(column)}>
              <span className={column.hidden ? 'sr-only' : undefined}>{column.label}</span>
            </th>
          ))}</tr>
        </thead>
        <tbody>
          {rows.map(({ id, cells }) => (
            <tr key={id}>
              {cells.map((cell, column) => (
                <td key={columns[column].label} className={cellClass(columns[column])}>
                  {cell}
                  {column === 0 && columns.map(({ label, optional }, other) => optional && (
                    <span className={styles.mobileMeta} key={label}><span className="sr-only">{label} </span>{cells[other]}</span>
                  ))}
                </td>
              ))}
            </tr>
          ))}
          {!rows.length && empty && <tr><td colSpan={columns.length} className="text-muted-foreground">{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  )
}

const statusTones: Record<string, string> = {
  Pago: styles.success, Publicado: styles.success, Ativo: styles.success, Visível: styles.success,
  Pendente: styles.pending, Rascunho: styles.pending,
  Inativo: styles.inactive, Estornado: styles.inactive, Oculta: styles.inactive,
  Indisponível: styles.inactive, Recusado: styles.inactive, Cancelado: styles.inactive,
}

export function Status({ value }: { value: string }) {
  return <span className={`${styles.status} ${statusTones[value] ?? ''}`}>{value}</span>
}

export function AdminUsers() {
  return (
    <div className={styles.panel}>
      <RecordsTable label="Usuários" columns={[{ label: 'Nome' }, { label: 'E-mail', optional: true }, { label: 'Função' }, { label: 'Status' }]}
        rows={demoUsers.map((user) => ({ id: user.email, cells: [user.name, user.email, user.role, <Status value={user.status} />] }))} />
    </div>
  )
}

export function AdminReports() {
  return (
    <div className={styles.panel}>
      <RecordsTable label="Relatório de vendas simuladas" columns={[{ label: 'Período' }, { label: 'Pedidos pagos', numeric: true }, { label: 'Vendas simuladas', numeric: true }]}
        rows={Object.values(salesPeriods).map((period) => ({ id: period.name, cells: [period.name, period.paid, money(salesTotal(period.values))] }))} />
    </div>
  )
}
