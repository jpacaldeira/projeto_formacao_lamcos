import { useState } from 'react'
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import type { CatalogFilters, NamedRelation } from '../lib/catalog'
import { CatalogPicker } from './catalog-picker'
import { checkoutStyles as shared } from './checkout'
import { colors } from './theme'

export type CatalogSelection = { author: NamedRelation | null; category: NamedRelation | null }

function priceField(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  return /^\d{1,6}(?:[,.]\d{1,2})?$/.test(trimmed) ? Number(trimmed.replace(',', '.')) : NaN
}

export function CatalogFilterPanel({ selection, filters, onApply }: {
  selection: CatalogSelection
  filters: CatalogFilters
  onApply: (selection: CatalogSelection, filters: CatalogFilters) => void
}) {
  const [author, setAuthor] = useState(selection.author)
  const [category, setCategory] = useState(selection.category)
  const [min, setMin] = useState(String(filters.minPrice ?? '').replace('.', ','))
  const [max, setMax] = useState(String(filters.maxPrice ?? '').replace('.', ','))
  const [error, setError] = useState('')

  function apply() {
    const minPrice = priceField(min)
    const maxPrice = priceField(max)
    if (Number.isNaN(minPrice) || Number.isNaN(maxPrice)) {
      setError('Informe um preço em reais com até duas casas decimais.')
      return
    }
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      setError('O preço mínimo deve ser menor ou igual ao máximo.')
      return
    }
    Keyboard.dismiss()
    onApply({ author, category }, { authorId: author?.id, categoryId: category?.id, minPrice, maxPrice })
  }

  return (
    <View style={shared.surface}>
      <CatalogPicker label="Autor" kind="authors" selected={author}
        emptyLabel="Todos os autores" canBrowse onSelect={setAuthor} />
      <CatalogPicker label="Categoria" kind="categories" selected={category}
        emptyLabel="Todas as categorias" canBrowse onSelect={setCategory} />
      <View style={styles.prices}>
        <View style={styles.field}>
          <Text style={shared.linkText}>Preço mínimo (R$)</Text>
          <TextInput accessibilityLabel="Preço mínimo (R$)" value={min} onChangeText={(value) => { setMin(value); setError('') }}
            keyboardType="decimal-pad" maxLength={9} placeholder="0,00" placeholderTextColor={colors.muted}
            style={styles.input} />
        </View>
        <View style={styles.field}>
          <Text style={shared.linkText}>Preço máximo (R$)</Text>
          <TextInput accessibilityLabel="Preço máximo (R$)" value={max} onChangeText={(value) => { setMax(value); setError('') }}
            keyboardType="decimal-pad" maxLength={9} placeholder="Sem limite" placeholderTextColor={colors.muted}
            style={styles.input} />
        </View>
      </View>
      {error ? <Text accessibilityRole="alert" style={shared.error}>{error}</Text> : null}
      <Pressable accessibilityRole="button" style={shared.primary} onPress={apply}>
        <Text style={shared.primaryText}>Aplicar filtros</Text>
      </Pressable>
      <Pressable accessibilityRole="button" style={shared.secondary} onPress={() => {
        Keyboard.dismiss()
        onApply({ author: null, category: null }, {})
      }}>
        <Text style={shared.linkText}>Limpar filtros</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  prices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  field: { gap: 6, flex: 1, minWidth: 108 },
  input: {
    minHeight: 48, color: colors.text, backgroundColor: colors.recess, borderColor: colors.line,
    borderWidth: 1, borderRadius: 9, paddingHorizontal: 10, fontSize: 16,
  },
})
