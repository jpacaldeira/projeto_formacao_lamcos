import { useState } from 'react'
import { Download } from 'lucide-react'
import { money } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AdminListFeedback, AdminPagination, useAdminData, useAdminList } from './admin-list'
import { AdminPicker, type SelectedRecord } from './admin-picker'
import { RecordsTable } from './admin-records'
import styles from './admin.module.css'

type SaleDay = {
  day: string
  orderCount: number
  paidCount: number
  refundedCount: number
  grossCents: number
  refundCents: number
  averageTicketCents: number
}

export type Sales = Omit<SaleDay, 'day'> & { from: string; to: string; days: SaleDay[] }

type Bestseller = { bookId: number; title: string; quantity: number; revenueCents: number }
type Reading = {
  activeReaders: number
  books: { bookId: number; title: string; readers: number; averagePercentage: number }[]
}
type Rating = { id: number; title: string; averageRating: number }
type Category = { id: number; name: string }

const brazilDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', dateStyle: 'short' })
const percentage = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 2 })
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

export function salesRange(days: number) {
  const to = brazilDay.format(new Date())
  const start = new Date(`${to}T00:00:00Z`)
  start.setUTCDate(start.getUTCDate() - days + 1)
  return { from: start.toISOString().slice(0, 10), to }
}

const reports = {
  vendas: 'Vendas',
  ranking: 'Mais vendidos',
  leitura: 'Engajamento',
  avaliacoes: 'Avaliações',
}

export function AdminReports({ openHidden }: { openHidden: () => void }) {
  const [report, setReport] = useState<keyof typeof reports>('vendas')
  const [range, setRange] = useState(() => salesRange(30))
  const [appliedRange, setAppliedRange] = useState(range)
  const [category, setCategory] = useState<SelectedRecord | null>(null)
  const filters = new URLSearchParams(appliedRange)
  if (category) filters.set('categoryId', String(category.id))

  return (
    <div className="grid min-w-0 gap-4">
      <nav aria-label="Tipos de relatório" className="flex flex-wrap gap-2">
        {Object.entries(reports).map(([value, label]) => (
          <Button key={value} type="button" size="sm" variant={report === value ? 'default' : 'outline'}
            aria-pressed={report === value} onClick={() => setReport(value as keyof typeof reports)}>{label}</Button>
        ))}
      </nav>
      {(report === 'vendas' || report === 'ranking') && (
        <div className={`${styles.panel} flex flex-wrap items-start gap-4 p-4`}>
          <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
            event.preventDefault()
            setAppliedRange(range)
          }}>
            <label className="grid gap-1 text-sm">
              De<Input type="date" value={range.from} min="0001-01-01" max={range.to || '9999-12-31'} required
                onChange={(event) => setRange({ ...range, from: event.target.value })} />
            </label>
            <label className="grid gap-1 text-sm">
              Até<Input type="date" value={range.to} min={range.from || '0001-01-01'} max="9999-12-31" required
                onChange={(event) => setRange({ ...range, to: event.target.value })} />
            </label>
            <Button type="submit" variant="outline">Aplicar período</Button>
          </form>
          <div className="grid w-full max-w-xs gap-1 sm:w-60">
            <span aria-hidden className="text-sm">Categoria</span>
            <AdminPicker<Category> label="Todas as categorias" endpoint="/categories"
              displayName={(item) => item.name} value={category} onChange={setCategory} />
          </div>
        </div>
      )}
      {report === 'vendas' && <SalesReport filters={filters.toString()} />}
      {report === 'ranking' && <BestsellerReport filters={filters.toString()} />}
      {report === 'leitura' && <ReadingReport />}
      {report === 'avaliacoes' && <RatingReport openHidden={openHidden} />}
    </div>
  )
}

function SalesReport({ filters }: { filters: string }) {
  const result = useAdminData<Sales>(`/reports/sales?${filters}`)
  const { data } = result
  return (
    <>
      <AdminListFeedback {...result} />
      {data && (
        <>
          <dl className={styles.metrics}>
            <div className={styles.panel}><dt>Receita bruta</dt><dd>{money(data.grossCents)}</dd></div>
            <div className={styles.panel}><dt>Reembolsos</dt><dd>{money(data.refundCents)}</dd></div>
            <div className={styles.panel}><dt>Ticket médio bruto</dt><dd>{money(data.averageTicketCents)}</dd></div>
          </dl>
          <section className={styles.panel} aria-label="Vendas por dia">
            <div className={styles.tableHeading}>
              <h2 className={styles.sectionTitle}>Vendas pela data do pedido</h2>
              <Button asChild variant="outline" size="sm">
                <a href={`/api/backend/reports/sales.csv?${filters}`} download="vendas.csv"><Download size={16} aria-hidden /> Exportar CSV</a>
              </Button>
            </div>
            <RecordsTable label="Vendas por dia" columns={[
              { label: 'Data' }, { label: 'Pedidos', optional: true }, { label: 'Pagos', optional: true },
              { label: 'Reembolsados', optional: true }, { label: 'Receita bruta', numeric: true },
              { label: 'Reembolsos', numeric: true },
            ]} rows={data.days.map((day) => ({
              id: day.day,
              cells: [
                day.day.split('-').reverse().join('/'), day.orderCount, day.paidCount,
                day.refundedCount, money(day.grossCents), money(day.refundCents),
              ],
            }))} empty="Nenhum pedido no período selecionado." />
          </section>
        </>
      )}
    </>
  )
}

function BestsellerReport({ filters }: { filters: string }) {
  const [sort, setSort] = useState('quantity')
  const params = new URLSearchParams(filters)
  params.set('sort', sort)
  const result = useAdminData<Bestseller[]>(`/reports/best-sellers?${params}`)
  return (
    <>
      <label className={`${styles.select} justify-self-start`}>
        <select aria-label="Ordenar livros mais vendidos" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="quantity">Por quantidade vendida</option>
          <option value="revenue">Por receita</option>
        </select>
      </label>
      <AdminListFeedback {...result} />
      {result.data && (
        <div className={styles.panel}>
          <RecordsTable label="Livros mais vendidos" columns={[
            { label: 'Livro' }, { label: 'Unidades', numeric: true }, { label: 'Receita', numeric: true },
          ]} rows={result.data.map((book, index) => ({
            id: book.bookId, cells: [`${index + 1}. ${book.title}`, book.quantity, money(book.revenueCents)],
          }))} empty="Nenhuma venda no período selecionado." />
        </div>
      )}
    </>
  )
}

function ReadingReport() {
  const result = useAdminData<Reading>('/reports/reading')
  return (
    <>
      <AdminListFeedback {...result} />
      {result.data && (
        <>
          <dl className={styles.metrics}>
            <div className={styles.panel}><dt>Leitores ativos em 30 dias</dt><dd>{result.data.activeReaders}</dd></div>
          </dl>
          <section className={styles.panel}>
            <div className={styles.tableHeading}><h2 className={styles.sectionTitle}>Mais lidos em 30 dias</h2></div>
            <RecordsTable label="Livros mais lidos" columns={[
              { label: 'Livro' }, { label: 'Leitores', numeric: true }, { label: 'Conclusão média', numeric: true },
            ]} rows={result.data.books.map((book) => ({
              id: book.bookId, cells: [book.title, book.readers, percentage.format(book.averagePercentage / 100)],
            }))} empty="Nenhum progresso de leitura nos últimos 30 dias." />
          </section>
        </>
      )}
    </>
  )
}

function RatingReport({ openHidden }: { openHidden: () => void }) {
  const list = useAdminList<Rating>('/reports/ratings', '')
  return (
    <>
      <AdminListFeedback {...list} />
      {!list.loading && !list.error && (
        <section className={styles.panel}>
          <div className={styles.tableHeading}>
            <h2 className={styles.sectionTitle}>Notas por livro</h2>
            <button type="button" className={styles.textAction} onClick={openHidden}>Ver avaliações ocultas</button>
          </div>
          <RecordsTable label="Médias de avaliações" columns={[{ label: 'Livro' }, { label: 'Nota média', numeric: true }]}
            rows={list.rows.map((book) => ({
              id: book.id, cells: [book.title, `${decimal.format(book.averageRating)} / 5`],
            }))} empty="Nenhum livro tem avaliações visíveis." />
        </section>
      )}
      <AdminPagination {...list} label="Paginação de notas por livro" />
    </>
  )
}
