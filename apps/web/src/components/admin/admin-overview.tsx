import { useId, useState } from 'react'
import { BookOpen, CalendarDays, ChevronRight, ShoppingBag, Wallet } from 'lucide-react'
import { money } from '@/lib/utils'
import { demoCatalog, demoOrders, demoReviews, salesPeriods, salesTotal } from './demo-admin'
import styles from './admin.module.css'

export function AdminOverview({
  openDrafts, openPending, openReviews, recentOrders,
}: {
  openDrafts: () => void
  openPending: () => void
  openReviews: () => void
  recentOrders: React.ReactNode
}) {
  const [period, setPeriod] = useState<keyof typeof salesPeriods>('week')
  const fill = useId()
  const data = salesPeriods[period]
  const total = salesTotal(data.values)
  const height = 120
  const width = 340
  const points = data.values.map((value, index) => [
    (width * index) / (data.values.length - 1),
    height * (1 - value / 100 / data.top),
  ])
  const line = 'M ' + points.map(([x, y]) => `${x} ${y}`).join(' L ')
  const followUp = [
    { title: 'Livros em rascunho', count: `${demoCatalog.filter((book) => book.draft).length} títulos`, open: openDrafts },
    { title: 'Pedidos pendentes', count: `${demoOrders.filter((order) => order.status === 'Pendente').length} pedido`, open: openPending },
    { title: 'Avaliações recentes', count: `${demoReviews.length} avaliações`, open: openReviews },
  ]

  return (
    <div className="grid gap-4">
      <div className={styles.pageHeading}>
        <h1>Visão geral</h1>
        <label className={styles.select}>
          <CalendarDays size={16} aria-hidden />
          <select aria-label="Período dos indicadores" value={period} onChange={(event) => setPeriod(event.target.value === 'month' ? 'month' : 'week')}>
            {Object.entries(salesPeriods).map(([key, value]) => <option key={key} value={key}>{value.name}</option>)}
          </select>
        </label>
      </div>
      <dl className={styles.metrics} aria-live="polite">
        <div className={styles.panel}><dt><Wallet size={16} aria-hidden />Vendas simuladas</dt><dd>{money(total)}</dd></div>
        <div className={styles.panel}><dt><ShoppingBag size={16} aria-hidden />Pedidos pagos</dt><dd>{data.paid}</dd></div>
        <div className={styles.panel}><dt><BookOpen size={16} aria-hidden />Livros publicados</dt><dd>{demoCatalog.filter((book) => !book.draft).length}</dd></div>
      </dl>
      <div className={styles.overviewGrid}>
        <section className={`${styles.panel} p-4 sm:p-5`} aria-label="Vendas no período">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className={styles.sectionTitle}>Vendas no período</h2>
            <span className="text-xs text-muted-foreground">{data.unit}</span>
          </div>
          <div className={styles.chart}>
            <div className={styles.scale} aria-hidden>
              <span>{data.top.toLocaleString('pt-BR')}</span><span>{data.top / 2}</span><span>0</span>
            </div>
            <div className={styles.plot}>
              <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={`${money(total)} em ${data.paid} pedidos pagos`}>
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
            <div className={styles.dates} aria-hidden>{data.dates.map((date) => <span key={date}>{date}</span>)}</div>
          </div>
        </section>
        <section className={`${styles.panel} p-4 sm:p-5`}>
          <h2 className={styles.sectionTitle}>Para acompanhar</h2>
          <ul className={styles.queue}>
            {followUp.map((item) => (
              <li key={item.title}>
                <button type="button" onClick={item.open}>
                  <span><strong>{item.title}</strong><small>{item.count}</small></span>
                  <ChevronRight size={17} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {recentOrders}
    </div>
  )
}
