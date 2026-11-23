import { useId, useState } from 'react'
import { CalendarDays, ChevronRight, ReceiptText, ShoppingBag, Wallet } from 'lucide-react'
import { money } from '@/lib/utils'
import { AdminOrders } from './admin-activity'
import { AdminListFeedback, useAdminData } from './admin-list'
import { salesRange, type Sales } from './admin-reports'
import styles from './admin.module.css'

const shortDay = new Intl.DateTimeFormat('pt-BR', { month: '2-digit', day: '2-digit', timeZone: 'UTC' })
const amountLabel = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

export function AdminOverview({
  openDrafts, openPending, openReviews, openOrders, busy, setBusy,
}: {
  openDrafts: () => void
  openPending: () => void
  openReviews: () => void
  openOrders: () => void
  busy: boolean
  setBusy: (value: boolean) => void
}) {
  const [period, setPeriod] = useState(7)
  const filters = new URLSearchParams(salesRange(period))
  const sales = useAdminData<Sales>(`/reports/sales?${filters}`)
  const { data } = sales
  const followUp = [
    { title: 'Livros em rascunho', open: openDrafts },
    { title: 'Pedidos pendentes', open: openPending },
    { title: 'Avaliações recentes', open: openReviews },
  ]

  return (
    <div className="grid gap-4">
      <div className={styles.pageHeading}>
        <h1>Visão geral</h1>
        <label className={styles.select}>
          <CalendarDays size={16} aria-hidden />
          <select aria-label="Período dos indicadores" value={period} onChange={(event) => setPeriod(Number(event.target.value))}>
            <option value={7}>Últimos 7 dias</option>
            <option value={30}>Últimos 30 dias</option>
          </select>
        </label>
      </div>
      {data && (
        <dl className={styles.metrics} aria-live="polite">
          <div className={styles.panel}><dt><Wallet size={16} aria-hidden />Receita líquida</dt><dd>{money(data.grossCents - data.refundCents)}</dd></div>
          <div className={styles.panel}><dt><ShoppingBag size={16} aria-hidden />Pedidos pagos</dt><dd>{data.paidCount}</dd></div>
          <div className={styles.panel}><dt><ReceiptText size={16} aria-hidden />Ticket médio bruto</dt><dd>{money(data.averageTicketCents)}</dd></div>
        </dl>
      )}
      <div className={styles.overviewGrid}>
        <section className={`${styles.panel} p-4 sm:p-5`} aria-label="Vendas no período">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className={styles.sectionTitle}>Vendas no período</h2>
            {data && <span className="text-xs text-muted-foreground">Receita líquida em R$</span>}
          </div>
          <div className="mt-2"><AdminListFeedback {...sales} /></div>
          {data && (data.paidCount ? <SalesChart data={data} period={period} /> : (
            <p className="mt-3 text-sm text-muted-foreground">Nenhum pedido pago no período.</p>
          ))}
        </section>
        <section className={`${styles.panel} p-4 sm:p-5`}>
          <h2 className={styles.sectionTitle}>Para acompanhar</h2>
          <ul className={styles.queue}>
            {followUp.map((item) => (
              <li key={item.title}>
                <button type="button" onClick={item.open}>
                    <span>{item.title}</span>
                  <ChevronRight size={17} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <AdminOrders recent={openOrders} busy={busy} setBusy={setBusy} onChange={sales.reload} />
    </div>
  )
}

function SalesChart({ data, period }: { data: Sales; period: number }) {
  const fill = useId()
  const amounts = new Map(data.days.map((day) => [day.day, day.grossCents - day.refundCents]))
  const start = new Date(`${data.from}T00:00:00Z`)
  const days = Array.from({ length: period }, (_, offset) => {
    const date = new Date(start)
    date.setUTCDate(date.getUTCDate() + offset)
    return { label: shortDay.format(date), cents: amounts.get(date.toISOString().slice(0, 10)) ?? 0 }
  })
  const top = Math.max(100, ...days.map(({ cents }) => Math.ceil(cents / 100) * 100))
  const width = 340
  const height = 120
  const line = 'M ' + days.map(({ cents }, index) => {
    const x = width * index / (days.length - 1)
    const y = height * (1 - cents / top)
    return `${x} ${y}`
  }).join(' L ')
  const ticks = [days[0], days[Math.floor(period / 2)], days[days.length - 1]]
  const orderCountLabel = data.paidCount === 1 ? '1 pedido pago' : `${data.paidCount} pedidos pagos`
  return (
    <div className={styles.chart}>
      <div className={styles.scale} aria-hidden>
        <span>{amountLabel.format(top / 100)}</span><span>{amountLabel.format(top / 200)}</span><span>0</span>
      </div>
      <div className={styles.plot}>
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img"
          aria-label={`${money(data.grossCents - data.refundCents)} em ${orderCountLabel}`}>
          <defs>
            <linearGradient id={fill} x1="0" y1="0" x2="0" y2="100%">
              <stop offset="0%" stopColor="currentColor" stopOpacity=".3" />
              <stop offset="100%" stopColor="currentColor" stopOpacity=".04" />
            </linearGradient>
          </defs>
          <path d={`${line} L ${width} ${height} L 0 ${height} Z`} fill={`url(#${fill})`} />
          <path d={line} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className={styles.dates} aria-hidden>{ticks.map(({ label }) => <span key={label}>{label}</span>)}</div>
    </div>
  )
}
