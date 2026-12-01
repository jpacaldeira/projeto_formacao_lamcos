import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { getCatalog, getCatalogOptions, type NamedRelation } from '../lib/catalog'
import { checkoutStyles as shared } from './checkout'
import { colors } from './theme'

export function CatalogPicker({ label, kind, selected, disabled = false, emptyLabel = 'Nenhum', canBrowse = false, onSelect }: {
  label: string
  kind: 'books' | 'authors' | 'categories'
  selected: NamedRelation | null
  disabled?: boolean
  emptyLabel?: string
  canBrowse?: boolean
  onSelect: (item: NamedRelation | null) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<NamedRelation[]>()
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [error, setError] = useState<string>()
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!expanded) return
    const controller = new AbortController()
    setItems(undefined)
    setError(undefined)
    const timer = setTimeout(() => {
      const lookup = kind === 'books'
        ? getCatalog(query.trim(), 1, controller.signal).then(({ data }) => ({
          options: data.map(({ id, title }) => ({ id, name: title })), lastPage: 1,
        }))
        : getCatalogOptions(kind, query.trim(), page, controller.signal, canBrowse ? 6 : 24)
          .then(({ data, metadata }) => ({ options: data, lastPage: canBrowse ? metadata.lastPage : 1 }))
      lookup.then((value) => {
        if (!controller.signal.aborted) {
          setItems(value.options.slice(0, 6))
          setLastPage(value.lastPage)
        }
      }).catch((failure: unknown) => {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Tente novamente.')
      })
    }, 220)
    return () => { clearTimeout(timer); controller.abort() }
  }, [attempt, canBrowse, expanded, kind, page, query])

  function pick(item: NamedRelation | null) {
    onSelect(item)
    setExpanded(false)
    setQuery('')
    setPage(1)
  }

  return (
    <View style={styles.group}>
      <Text style={shared.linkText}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={'Alterar ' + label.toLowerCase()}
        accessibilityState={{ expanded }} disabled={disabled} onPress={() => setExpanded((current) => !current)} style={styles.field}>
        <Text style={styles.value}>{selected?.name ?? emptyLabel}</Text>
        <Text style={shared.muted}>{expanded ? 'Fechar' : 'Alterar'}</Text>
      </Pressable>
      {expanded && (
        <View style={styles.options}>
          <TextInput accessibilityLabel={'Buscar ' + label.toLowerCase()} placeholder={kind === 'books' ? 'Buscar título' : 'Buscar nome'}
            placeholderTextColor={colors.muted} maxLength={255} value={query} onChangeText={(value) => { setQuery(value); setPage(1) }} editable={!disabled} style={styles.search} />
          {selected && <Pressable accessibilityRole="button" disabled={disabled} style={shared.back} onPress={() => pick(null)}>
            <Text style={shared.muted}>Limpar escolha</Text>
          </Pressable>}
          {items?.map((item) => (
            <Pressable key={item.id} accessibilityRole="button" disabled={disabled} onPress={() => pick(item)} style={styles.option}>
              <Text style={styles.value}>{item.name}</Text>
            </Pressable>
          ))}
          {items && (page > 1 || page < lastPage) && (
            <View style={styles.paging}>
              {page > 1 && <Pressable accessibilityRole="button" disabled={disabled} style={shared.back} onPress={() => setPage(page - 1)}>
                <Text style={shared.linkText}>Anteriores</Text>
              </Pressable>}
              {page < lastPage && <Pressable accessibilityRole="button" disabled={disabled} style={shared.back} onPress={() => setPage(page + 1)}>
                <Text style={shared.linkText}>Mais opções</Text>
              </Pressable>}
            </View>
          )}
          {error ? <Pressable accessibilityRole="button" accessibilityLabel="Tentar buscar novamente" style={shared.back}
            onPress={() => setAttempt((value) => value + 1)}><Text style={shared.error}>{error} Tentar novamente</Text></Pressable>
            : !items ? <Text style={shared.muted}>Buscando…</Text>
              : items.length === 0 && <Text style={shared.muted}>Nenhum resultado.</Text>}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  field: { minHeight: 48, borderWidth: 1, borderColor: colors.line, padding: 12, borderRadius: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  value: { color: colors.text, flexShrink: 1, fontSize: 15 },
  options: { backgroundColor: colors.recess, borderRadius: 12, padding: 10, gap: 4 },
  search: { minHeight: 48, borderColor: colors.line, borderWidth: 1, borderRadius: 8, color: colors.text, paddingHorizontal: 10, fontSize: 16 },
  paging: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  option: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
})
