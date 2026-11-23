import { useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AdminListFeedback, AdminPagination, useAdminList } from './admin-list'

export type SelectedRecord = { id: number; label: string }

export function AdminPicker<T extends { id: number }>({ label, endpoint, fixedFilters = '', value, onChange, displayName, excludeId, disabled }: {
  label: string
  endpoint: string
  fixedFilters?: string
  value: SelectedRecord | null
  onChange: (value: SelectedRecord | null) => void
  displayName: (record: T) => string
  excludeId?: number
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  function close() {
    setOpen(false)
    trigger.current?.focus()
  }
  return (
    <div className="grid min-w-0 content-start gap-1" onKeyDown={(event) => {
      if (open && event.key === 'Escape') {
        event.preventDefault()
        close()
      }
    }}>
      <Button type="button" ref={trigger} variant="outline" className="w-full justify-between text-left"
        aria-label={value ? `${label}, ${value.label}` : label}
        aria-expanded={open} disabled={disabled} onClick={() => setOpen(!open)}>
        <span className="min-w-0 truncate">{value?.label ?? label}</span>
        <ChevronDown size={16} aria-hidden />
      </Button>
      {open && (
        <PickerOptions label={label} endpoint={endpoint} fixedFilters={fixedFilters} value={value}
          onChange={(choice: SelectedRecord | null) => { onChange(choice); close() }}
          displayName={displayName} excludeId={excludeId} disabled={disabled} />
      )}
    </div>
  )
}

function PickerOptions<T extends { id: number }>({ label, endpoint, fixedFilters, value, onChange, displayName, excludeId, disabled }: {
  label: string
  endpoint: string
  fixedFilters: string
  value: SelectedRecord | null
  onChange: (value: SelectedRecord | null) => void
  displayName: (record: T) => string
  excludeId?: number
  disabled?: boolean
}) {
  const [query, setQuery] = useState('')
  const filters = new URLSearchParams(fixedFilters)
  if (query.trim()) filters.set('search', query.trim())
  const list = useAdminList<T>(endpoint, filters.toString(), 8)
  const results = list.rows.filter(({ id }) => id !== excludeId)
  return (
    <div className="grid gap-2 rounded-lg border border-border bg-background p-2">
      <label className="relative block">
        <Search size={16} className="pointer-events-none absolute top-3.5 left-3 text-muted-foreground" aria-hidden />
        <Input type="search" autoFocus className="pl-9 text-sm" aria-label={`Buscar opção para ${label}`}
          value={query} maxLength={255} disabled={disabled}
          onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault() }}
          onChange={(event) => { list.setPage(1); setQuery(event.target.value) }} />
      </label>
      <AdminListFeedback {...list} />
      {!list.loading && !list.error && !results.length && <p className="text-sm text-muted-foreground">Nenhum registro encontrado.</p>}
      {results.map((record) => (
        <Button type="button" variant="ghost" size="sm" key={record.id} className="justify-start text-left"
          disabled={disabled} onClick={() => onChange({ id: record.id, label: displayName(record) })}>
          {value?.id === record.id && <Check size={15} aria-hidden />}
          <span className="min-w-0 truncate">{displayName(record)}</span>
        </Button>
      ))}
      <AdminPagination {...list} label={`Paginação de ${label}`} disabled={disabled} />
      {value && <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={() => onChange(null)}>Limpar seleção</Button>}
    </div>
  )
}
