import type { ReactNode } from 'react'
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

export type CommerceAccount = { name: string | null; active: boolean }
export type CommerceBook = { title: string; status: 'draft' | 'published' | 'unavailable' | 'deleted' }

export function RecordIdentity({ kind, id, name, status }: {
  kind: 'Livro' | 'Conta'
  id: number
  name?: string | null
  status?: string
}) {
  if (!status) return <span>{name || kind} #{id}</span>
  return (
    <details className={styles.recordIdentity}>
      <summary>
        {name || (kind === 'Conta' ? 'Conta sem nome' : 'Livro')} <span>#{id}</span>
      </summary>
      <p>{status}</p>
    </details>
  )
}

export const commerceBookStatus: Record<CommerceBook['status'], string> = {
  draft: 'Rascunho', published: 'Publicado', unavailable: 'Indisponível', deleted: 'Excluído',
}

const statusTones: Record<string, string> = {
  Pago: styles.success, Publicado: styles.success, Ativo: styles.success, Ativa: styles.success, Visível: styles.success,
  Pendente: styles.pending, Rascunho: styles.pending,
  Inativo: styles.inactive, Reembolsado: styles.inactive, Revogada: styles.inactive, Oculta: styles.inactive,
  'Acesso suspenso': styles.pending, Excluído: styles.inactive,
  Indisponível: styles.inactive, Recusado: styles.inactive, Cancelado: styles.inactive,
}

export function Status({ value }: { value: string }) {
  return <span className={`${styles.status} ${statusTones[value] ?? ''}`}>{value}</span>
}
