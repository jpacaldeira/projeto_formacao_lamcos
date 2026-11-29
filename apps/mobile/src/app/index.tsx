import { useEffect, useState } from 'react'
import { Image } from 'expo-image'
import { Link } from 'expo-router'
import { FlatList, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { bookAuthors, bookPrice, getCatalog, type Book } from '../lib/catalog'
import { useCart } from '../lib/cart'
import { useSession } from '../lib/session'
import { BookCover } from '../ui/book-cover'
import { Status } from '../ui/status'
import { colors, layout, serif } from '../ui/theme'

type CatalogRequest = { search: string; page: number }
type CatalogResult = { request: CatalogRequest; books: Book[]; lastPage: number; total: number }
type CatalogError = { request: CatalogRequest; message: string }

function BookLink({ book, featured, width }: { book: Book; featured?: boolean; width?: number }) {
  const authors = bookAuthors(book)
  const price = bookPrice(book)
  return (
    <Link href={{ pathname: '/livros/[id]', params: { id: String(book.id) } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={book.title + ', ' + authors + ', ' + price}
        style={featured ? styles.feature : { ...styles.card, width }}
        android_ripple={{ color: '#fff5d61a' }}
      >
        <BookCover book={book} style={featured ? styles.featureCover : undefined} />
        <View style={featured ? styles.featureCopy : styles.cardCopy}>
          {featured && book.categories[0] && (
            <Text numberOfLines={1} style={styles.featureCategory}>{book.categories[0].name}</Text>
          )}
          <Text numberOfLines={featured ? 3 : 2} style={featured ? styles.featureTitle : styles.bookTitle}>
            {book.title}
          </Text>
          <Text numberOfLines={2} style={[styles.author, !featured && styles.center]}>{authors}</Text>
          <Text style={featured ? styles.featurePrice : styles.price}>{price}</Text>
          {featured && <Text style={styles.featureAction}>Ver detalhes</Text>}
        </View>
      </Pressable>
    </Link>
  )
}

export default function CatalogScreen() {
  const { session } = useSession()
  const { bookIds } = useCart()
  const window = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const width = window.width - insets.left - insets.right
  const [input, setInput] = useState('')
  const [request, setRequest] = useState<CatalogRequest>({ search: '', page: 1 })
  const [result, setResult] = useState<CatalogResult>()
  const [failure, setFailure] = useState<CatalogError>()

  useEffect(() => {
    const search = input.trim()
    const timer = setTimeout(() => {
      setRequest((current) => current.search === search ? current : { search, page: 1 })
    }, 240)
    return () => clearTimeout(timer)
  }, [input])

  useEffect(() => {
    const controller = new AbortController()
    getCatalog(request.search, request.page, controller.signal)
      .then(({ data, metadata }) => {
        if (controller.signal.aborted) return
        setResult((current) => {
          const previous = request.page > 1 && current?.request.search === request.search ? current.books : []
          const books = new Map([...previous, ...data].map((book) => [book.id, book]))
          return { request, books: [...books.values()], lastPage: metadata.lastPage, total: metadata.total }
        })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'Confira a conexão e tente novamente.'
        setFailure({ request, message })
      })
    return () => controller.abort()
  }, [request])

  const listing = result?.request.search === request.search ? result : undefined
  const error = failure?.request === request ? failure.message : undefined
  const loading = result?.request !== request && !error
  const books = listing?.books ?? []
  const featured = request.search === '' && books.length > 1 ? books[0] : undefined
  const columns = width >= 960 ? 4 : width >= 650 ? 3 : 2
  const gap = width >= 650 ? 20 : 14
  const cardWidth = (Math.min(width, 1080) - 40 - gap * (columns - 1)) / columns
  const retry = () => setRequest({ ...request })

  return (
    <SafeAreaView style={layout.screen}>
      <FlatList
        key={columns}
        data={featured ? books.slice(1) : books}
        numColumns={columns}
        keyExtractor={(book) => String(book.id)}
        renderItem={({ item }) => <BookLink book={item} width={cardWidth} />}
        contentContainerStyle={[layout.frame, styles.content]}
        columnWrapperStyle={{ gap }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onRefresh={() => setRequest({ search: request.search, page: 1 })}
        refreshing={Boolean(loading && listing && request.page === 1)}
        ListHeaderComponent={
          <View>
            <View style={styles.brand}>
              <View style={styles.wordmark}>
                <Image
                  source={require('../../assets/orelha-simbolo.svg')}
                  style={styles.mark}
                  contentFit="contain"
                  accessible={false}
                />
                <Text style={styles.brandName}>Orelha</Text>
              </View>
              <View style={styles.headerActions}>
                <Link href="/carrinho" asChild>
                  <Pressable accessibilityRole="link" style={({ pressed }) => [styles.accountLink, pressed && styles.pressed]}>
                    <Text style={styles.clearLabel}>Carrinho{bookIds.length ? ' (' + bookIds.length + ')' : ''}</Text>
                  </Pressable>
                </Link>
                <Link href={session ? '/conta' : '/entrar'} asChild>
                  <Pressable accessibilityRole="link" style={({ pressed }) => [styles.accountLink, pressed && styles.pressed]}>
                    <Text style={styles.clearLabel}>{session ? 'Minha conta' : 'Entrar'}</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
            <View style={styles.search}>
              <TextInput
                accessibilityLabel="Buscar por livro, autor ou categoria"
                placeholder="Buscar por livro, autor ou categoria"
                placeholderTextColor={colors.muted}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                maxLength={255}
                value={input}
                onChangeText={setInput}
                style={styles.input}
              />
              {input.length > 0 && (
                <Pressable accessibilityRole="button" onPress={() => setInput('')} style={styles.clear}>
                  <Text style={styles.clearLabel}>Limpar</Text>
                </Pressable>
              )}
            </View>
            {featured && <BookLink book={featured} featured />}
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={styles.headingTitle}>
                {request.search ? 'Resultados' : 'Catálogo'}
              </Text>
              {listing && <Text style={styles.count}>{listing.total} {listing.total === 1 ? 'livro' : 'livros'}</Text>}
            </View>
          </View>
        }
        ListEmptyComponent={loading ? (
          <Status loading title="Carregando catálogo" />
        ) : error ? (
          <Status title="Catálogo indisponível" message={error} retry={retry} />
        ) : (
          <Status title="Nenhum livro encontrado" message={request.search
            ? 'Tente outro título, autor ou categoria.'
            : 'Os livros publicados aparecerão aqui.'} />
        )}
        ListFooterComponent={books.length > 0 ? (
          <View style={styles.footer}>
            {error ? (
              <Status title="Consulta interrompida" message={error} retry={retry} />
            ) : loading && request.page > 1 ? (
              <Status title="Carregando mais livros" loading />
            ) : listing && listing.request.page < listing.lastPage && (
              <Pressable
                accessibilityRole="button"
                style={({ pressed }) => [styles.more, pressed && styles.pressed]}
                onPress={() => setRequest({ search: request.search, page: listing.request.page + 1 })}
              >
                <Text style={styles.clearLabel}>Carregar mais livros</Text>
              </Pressable>
            )}
          </View>
        ) : undefined}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  content: { paddingBottom: 30 },
  brand: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: 57 },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  accountLink: {
    minHeight: 48, justifyContent: 'center', paddingHorizontal: 14,
    borderWidth: 1, borderColor: colors.line, borderRadius: 12,
  },
  mark: { width: 30, height: 25 },
  brandName: { color: colors.cream, fontSize: 24, fontWeight: '600', letterSpacing: -0.7 },
  search: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 24, borderWidth: 1,
    borderColor: colors.line, backgroundColor: colors.recess, marginTop: 5, marginBottom: 22,
  },
  input: { flex: 1, minWidth: 0, minHeight: 47, paddingHorizontal: 16, color: colors.text, fontSize: 16 },
  clear: { paddingHorizontal: 14, minHeight: 46, justifyContent: 'center' },
  clearLabel: { color: colors.cream, fontSize: 14, fontWeight: '600' },
  feature: {
    flexDirection: 'row', alignItems: 'center', gap: 16, padding: 14,
    backgroundColor: colors.surface, borderRadius: 16, marginBottom: 25,
  },
  featureCover: { width: '39%', maxWidth: 172, flexShrink: 0 },
  featureCopy: { flex: 1, minWidth: 0, gap: 7 },
  featureCategory: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  featureTitle: { fontFamily: serif, color: colors.cream, fontSize: 29, letterSpacing: -0.5 },
  featurePrice: { color: colors.cream, fontSize: 16, fontWeight: '700', marginTop: 3 },
  featureAction: { color: colors.cream, fontSize: 14, fontWeight: '600', textDecorationLine: 'underline', marginTop: 4 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginBottom: 16 },
  headingTitle: { color: colors.cream, fontFamily: serif, fontSize: 30, letterSpacing: -0.4 },
  count: { color: colors.muted, fontSize: 13 },
  card: { marginBottom: 22 },
  cardCopy: { gap: 4, paddingTop: 8, paddingHorizontal: 2 },
  bookTitle: { color: colors.cream, fontSize: 15, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  author: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  center: { textAlign: 'center' },
  price: { color: colors.text, fontSize: 14, lineHeight: 19, fontWeight: '600', marginTop: 3, textAlign: 'center' },
  pressed: { opacity: 0.8 },
  footer: { alignItems: 'center' },
  more: {
    minHeight: 48, paddingHorizontal: 18, justifyContent: 'center',
    borderRadius: 12, borderWidth: 1, borderColor: colors.line,
  },
})
