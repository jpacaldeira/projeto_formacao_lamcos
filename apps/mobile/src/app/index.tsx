import { useEffect, useState } from 'react'
import { Image } from 'expo-image'
import { Link } from 'expo-router'
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native'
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

function BookLink({ book, width }: { book: Book; width: number }) {
  return (
    <Link href={{ pathname: '/livros/[id]', params: { id: String(book.id) } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={book.title + ', ' + bookAuthors(book) + ', ' + bookPrice(book)}
        style={{ ...styles.card, width }}
        android_ripple={{ color: '#fff5d61a' }}
      >
        <BookCover book={book} />
        <View style={styles.cardCopy}>
          <Text numberOfLines={2} style={styles.bookTitle}>{book.title}</Text>
          <Text numberOfLines={2} style={styles.author}>{bookAuthors(book)}</Text>
          <Text style={styles.price}>{bookPrice(book)}</Text>
        </View>
      </Pressable>
    </Link>
  )
}

function FeaturedShelf({ books, width }: { books: Book[]; width: number }) {
  const [selected, setSelected] = useState(0)
  const card = Math.round(Math.min(width * 0.47, 184))
  const gap = 12
  const focused = books[selected] ?? books[0]

  return (
    <View style={styles.opening}>
      <Text accessibilityRole="header" style={styles.openingTitle}>
        Só mais <Text style={styles.titleItalic}>um capítulo.</Text>
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast"
        snapToInterval={card + gap} disableIntervalMomentum
        contentContainerStyle={{ gap, paddingHorizontal: (width - card) / 2 }}
        onScroll={(event) => {
          const offset = event.nativeEvent.contentOffset.x
          setSelected(Math.max(0, Math.min(books.length - 1, Math.round(offset / (card + gap)))))
        }} scrollEventThrottle={32} style={styles.shelf}>
        {books.map((book, index) => (
          <Link key={book.id} href={{ pathname: '/livros/[id]', params: { id: String(book.id) } }} asChild>
            <Pressable accessibilityRole="link" accessibilityLabel={'Ver detalhes de ' + book.title}
              style={{ width: card, opacity: index === selected ? 1 : 0.74 }}>
              <BookCover book={book} />
            </Pressable>
          </Link>
        ))}
      </ScrollView>
      <View style={styles.dots} accessible={false} importantForAccessibility="no-hide-descendants">
        {books.map((book, index) => <View key={book.id} style={[styles.dot, index === selected && styles.dotSelected]} />)}
      </View>
      <Link href={{ pathname: '/livros/[id]', params: { id: String(focused.id) } }} asChild>
        <Pressable accessibilityRole="link" style={styles.openingCopy}>
          <Text numberOfLines={2} style={styles.openingBook}>{focused.title}</Text>
          <Text numberOfLines={2} style={styles.author}>{bookAuthors(focused)} · {bookPrice(focused)}</Text>
        </Pressable>
      </Link>
    </View>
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
  const featured = !input.trim() && !request.search ? books.slice(0, 5) : []
  const shelfWidth = Math.max(1, Math.min(width, 1080) - 40)
  const accountName = session?.user.fullName || session?.user.email || ''
  const initials = accountName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const columns = width >= 960 ? 4 : width >= 650 ? 3 : 2
  const gap = width >= 650 ? 20 : 14
  const cardWidth = (Math.min(width, 1080) - 40 - gap * (columns - 1)) / columns
  const retry = () => setRequest({ ...request })

  return (
    <SafeAreaView style={layout.screen}>
      <View style={StyleSheet.flatten([layout.frame, styles.headerFrame])}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.wordmark}>
              <Image source={require('../../assets/orelha-simbolo.svg')} style={styles.mark}
                contentFit="contain" accessible={false} />
              <Text style={styles.brandName}>Orelha</Text>
            </View>
            <View style={styles.headerActions}>
              <Link href="/carrinho" asChild>
                <Pressable accessibilityRole="link" accessibilityLabel={bookIds.length ? 'Carrinho, ' + bookIds.length + ' livros' : 'Carrinho'}
                  style={styles.action} android_ripple={{ color: '#fff5d61a', borderless: true }}>
                  <View style={styles.bag} accessible={false}>
                    <View style={styles.bagHandle} />
                    {bookIds.length > 0 && <Text style={styles.cartCount}>{bookIds.length}</Text>}
                  </View>
                </Pressable>
              </Link>
              <Link href={session ? '/conta' : '/entrar'} asChild>
                <Pressable accessibilityRole="link" accessibilityLabel={session ? 'Minha conta' : 'Entrar'}
                  style={styles.action} android_ripple={{ color: '#fff5d61a', borderless: true }}>
                  <Text style={session ? styles.avatar : styles.clearLabel}>{session ? initials : 'Entrar'}</Text>
                </Pressable>
              </Link>
            </View>
          </View>
          <View style={styles.search}>
            <View style={styles.searchIcon} accessible={false}><View style={styles.searchHandle} /></View>
            <TextInput accessibilityLabel="Buscar por livro, autor ou categoria"
              placeholder="Buscar por livro, autor ou categoria" placeholderTextColor={colors.muted}
              autoCorrect={false} autoCapitalize="none" returnKeyType="search" maxLength={255}
              value={input} onChangeText={setInput} style={styles.input} />
            {input.length > 0 && (
              <Pressable accessibilityRole="button" onPress={() => setInput('')} style={styles.clear}>
                <Text style={styles.clearLabel}>Limpar</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
      <FlatList
        key={columns}
        data={books}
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
            {featured.length > 0 && <FeaturedShelf key={shelfWidth + ':' + featured[0].id} books={featured} width={shelfWidth} />}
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
  headerFrame: { maxWidth: 1080, paddingHorizontal: 12, zIndex: 1 },
  header: { marginTop: 6, marginBottom: 12, borderRadius: 24, backgroundColor: colors.surface, padding: 8 },
  brand: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', minHeight: 48, paddingHorizontal: 8, gap: 4 },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  action: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, minWidth: 48, minHeight: 48, paddingHorizontal: 6 },
  avatar: { color: colors.cream, backgroundColor: colors.line, borderRadius: 17, minWidth: 34, lineHeight: 34, textAlign: 'center', fontSize: 13, fontWeight: '600' },
  bag: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, borderColor: colors.cream, marginTop: 4 },
  bagHandle: { position: 'absolute', width: 8, height: 7, left: 3.5, top: -5, borderRadius: 4, borderWidth: 1.5, borderBottomWidth: 0, borderColor: colors.cream },
  cartCount: { position: 'absolute', top: -9, left: 10, color: colors.ink, backgroundColor: colors.cream, borderRadius: 9, minWidth: 17, paddingHorizontal: 3, lineHeight: 17, textAlign: 'center', fontSize: 10, fontWeight: '700' },
  mark: { width: 31, height: 24 },
  brandName: { color: colors.cream, fontSize: 24, fontWeight: '500', letterSpacing: -0.7 },
  search: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 22, borderWidth: 1,
    borderColor: colors.line, backgroundColor: colors.recess, marginTop: 5,
  },
  searchIcon: { marginLeft: 14, width: 14, height: 14, borderRadius: 8, borderWidth: 1.6, borderColor: colors.muted },
  searchHandle: { position: 'absolute', width: 6, height: 1.6, backgroundColor: colors.muted, right: -4, bottom: -2, transform: [{ rotate: '45deg' }] },
  input: { flex: 1, minWidth: 0, minHeight: 46, paddingHorizontal: 12, color: colors.text, fontSize: 15 },
  clear: { paddingHorizontal: 14, minHeight: 46, justifyContent: 'center' },
  clearLabel: { color: colors.cream, fontSize: 14, fontWeight: '600' },
  opening: { alignItems: 'center', marginTop: 8, marginBottom: 26, gap: 12 },
  openingTitle: { maxWidth: 520, fontFamily: serif, color: colors.cream, fontSize: 38, lineHeight: 42, letterSpacing: -1.4, textAlign: 'center', paddingHorizontal: 8 },
  titleItalic: { fontStyle: 'italic' },
  shelf: { width: '100%', marginTop: 3 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 10 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.muted, opacity: 0.55 },
  dotSelected: { width: 17, opacity: 1, backgroundColor: colors.cream },
  openingCopy: { minHeight: 48, paddingHorizontal: 10, justifyContent: 'center', alignItems: 'center', gap: 4 },
  openingBook: { color: colors.cream, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginBottom: 16 },
  headingTitle: { color: colors.cream, fontFamily: serif, fontSize: 30, letterSpacing: -0.4 },
  count: { color: colors.muted, fontSize: 13 },
  card: { marginBottom: 22 },
  cardCopy: { gap: 4, paddingTop: 8, paddingHorizontal: 2 },
  bookTitle: { color: colors.cream, fontSize: 15, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  author: { color: colors.muted, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  price: { color: colors.text, fontSize: 14, lineHeight: 19, fontWeight: '600', marginTop: 3, textAlign: 'center' },
  pressed: { opacity: 0.8 },
  footer: { alignItems: 'center' },
  more: {
    minHeight: 48, paddingHorizontal: 18, justifyContent: 'center',
    borderRadius: 12, borderWidth: 1, borderColor: colors.line,
  },
})
