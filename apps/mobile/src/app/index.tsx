import { useEffect, useMemo, useState } from 'react'
import { LinearGradient } from 'expo-linear-gradient'
import { Image } from 'expo-image'
import { Link } from 'expo-router'
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { bookAuthors, bookPrice, getCatalog, type Book, type CatalogFilters } from '../lib/catalog'
import { useCart } from '../lib/cart'
import { useSession } from '../lib/session'
import { Avatar } from '../ui/avatar'
import { BookCover } from '../ui/book-cover'
import { Status } from '../ui/status'
import { colors, layout, serif } from '../ui/theme'

type CatalogRequest = { search: string; page: number; filters: CatalogFilters }

function homeShelves(books: Book[], latest: Book[] | undefined, seed: number) {
  const offset = Math.floor(seed * books.length)
  const rotated = [...books.slice(offset), ...books.slice(0, offset)]
  const recent = [...(latest ?? rotated)].sort((a, b) => (Date.parse(b.createdAt) - Date.parse(a.createdAt)) || b.id - a.id)
    .slice(0, Math.min(8, Math.ceil(books.length / 3)))
  const recentIds = new Set(recent.map(({ id }) => id))
  const remaining = rotated.filter(({ id }) => !recentIds.has(id))
  const categoryOptions = new Map(remaining.flatMap((book) => book.categories.map((category) => [category.id, category])))
  const eligible = [...categoryOptions.values()].map((category) => ({
    ...category, books: remaining.filter((book) => book.categories.some(({ id }) => id === category.id)).slice(0, 8),
  })).filter((category) => category.books.length >= 3 && remaining.length - category.books.length >= 3)
  const category = eligible[Math.floor(seed * eligible.length)]
  const categoryIds = new Set(category?.books.map(({ id }) => id))
  return {
    featured: rotated.slice(0, 5),
    recent,
    discovery: remaining.filter(({ id }) => !categoryIds.has(id)).slice(0, 10),
    category,
  }
}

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

function CatalogShelf({ title, books, width, onExplore }: {
  title: string
  books: Book[]
  width: number
  onExplore?: () => void
}) {
  const [scroll, setScroll] = useState(0)
  const cardWidth = Math.min(146, Math.round(width / 2.45))
  const gap = 12
  const max = Math.max(0, books.length * (cardWidth + gap) - gap - width)
  if (!books.length) return null
  return (
    <View style={styles.catalogShelf}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.shelfTitle}>{title}</Text>
        {onExplore && <Pressable accessibilityRole="button" onPress={onExplore} style={styles.shelfAction}>
          <Text style={styles.clearLabel}>Ver categoria</Text>
        </Pressable>}
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast"
          snapToInterval={cardWidth + gap} contentContainerStyle={{ gap }}
          onScroll={(event) => setScroll(event.nativeEvent.contentOffset.x)} scrollEventThrottle={32}>
          {books.map((book) => <BookLink key={book.id} book={book} width={cardWidth} />)}
        </ScrollView>
        {scroll > 1 && <LinearGradient pointerEvents="none" colors={[colors.background, '#1b1b2800']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.fadeLeft} />}
        {scroll < max - 1 && <LinearGradient pointerEvents="none" colors={['#1b1b2800', colors.background]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.fadeRight} />}
      </View>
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
  const [browse, setBrowse] = useState(false)
  const [categoryName, setCategoryName] = useState<string>()
  const [seed] = useState(Math.random)
  const [request, setRequest] = useState<CatalogRequest>({ search: '', page: 1, filters: {} })
  const [recentBooks, setRecentBooks] = useState<Book[]>()
  const [result, setResult] = useState<CatalogResult>()
  const [failure, setFailure] = useState<CatalogError>()

  useEffect(() => {
    const search = input.trim()
    const timer = setTimeout(() => {
      setRequest((current) => current.search === search ? current : { ...current, search, page: 1 })
    }, 240)
    return () => clearTimeout(timer)
  }, [input])

  useEffect(() => {
    const controller = new AbortController()
    getCatalog(request.search, request.page, controller.signal, request.filters)
      .then(({ data, metadata }) => {
        if (controller.signal.aborted) return
        setResult((current) => {
          const previous = request.page > 1 && current?.request.search === request.search && current?.request.filters === request.filters ? current.books : []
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

  const listing = result?.request.search === request.search && result.request.filters === request.filters ? result : undefined
  const error = failure?.request === request ? failure.message : undefined
  const loading = result?.request !== request && !error
  const books = listing?.books
  const shelves = useMemo(() => homeShelves(books ?? [], recentBooks, seed), [books, recentBooks, seed])
  const home = !browse && !input.trim() && !request.search && !request.filters.categoryId && request.filters.maxPrice === undefined
  useEffect(() => {
    if (!home) return
    const controller = new AbortController()
    getCatalog('', 1, controller.signal, { sort: 'recent' }).then(({ data }) => {
      if (!controller.signal.aborted) setRecentBooks(data)
    }).catch(() => undefined)
    return () => controller.abort()
  }, [home])
  const shelfWidth = Math.max(1, Math.min(width, 1080) - 40)
  const accountName = session?.user.fullName || session?.user.email || ''
  const columns = width >= 960 ? 4 : width >= 650 ? 3 : 2
  const gap = width >= 650 ? 20 : 14
  const cardWidth = (Math.min(width, 1080) - 40 - gap * (columns - 1)) / columns
  const retry = () => setRequest({ ...request })
  const showHome = () => {
    setCategoryName(undefined)
    setBrowse(false)
    setInput('')
    setRequest({ search: '', page: 1, filters: {} })
  }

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
              <Link href={session ? '/perfil' : '/entrar'} asChild>
                <Pressable accessibilityRole="link" accessibilityLabel={session ? 'Meu perfil' : 'Entrar'}
                  style={styles.action} android_ripple={{ color: '#fff5d61a', borderless: true }}>
                  {session ? <Avatar name={accountName} path={session.user.avatarUrl} token={session.token} size={34} version={session.user.updatedAt} />
                    : <Text style={styles.clearLabel}>Entrar</Text>}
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
        key={columns + ':' + home}
        data={home ? [] : books ?? []}
        numColumns={columns}
        keyExtractor={(book) => String(book.id)}
        renderItem={({ item }) => <BookLink book={item} width={cardWidth} />}
        contentContainerStyle={[layout.frame, styles.content]}
        columnWrapperStyle={{ gap }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onRefresh={() => setRequest({ ...request, page: 1 })}
        refreshing={Boolean(loading && listing && request.page === 1)}
        ListHeaderComponent={
          <View>
            {home && shelves.featured.length > 0 && <>
              <FeaturedShelf key={shelfWidth + ':' + shelves.featured[0].id} books={shelves.featured} width={shelfWidth} />
              <CatalogShelf title="Adicionados recentemente" books={shelves.recent} width={shelfWidth} />
              <CatalogShelf title="Para descobrir" books={shelves.discovery} width={shelfWidth} />
              {shelves.category && <CatalogShelf title={shelves.category.name} books={shelves.category.books}
                width={shelfWidth} onExplore={() => {
                  const category = shelves.category
                  if (!category) return
                  setCategoryName(category.name)
                  setBrowse(true)
                  setRequest({ search: '', page: 1, filters: { categoryId: category.id } })
                }} />}
              <Pressable accessibilityRole="button" style={styles.more} onPress={() => setBrowse(true)}>
                <Text style={styles.clearLabel}>Ver todos os livros</Text>
              </Pressable>
            </>}
            {!home && <>
              <View style={styles.heading}>
                <Text accessibilityRole="header" style={styles.headingTitle}>{request.search ? 'Resultados' : categoryName ?? 'Catálogo'}</Text>
                {listing && <Text style={styles.count}>{listing.total} {listing.total === 1 ? 'livro' : 'livros'}</Text>}
              </View>
              <View style={styles.filters}>
                {([['Todos os preços', undefined], ['Grátis', 0], ['Até R$ 30', 30], ['Até R$ 60', 60]] as const).map(([label, maxPrice]) => (
                  <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: request.filters.maxPrice === maxPrice }}
                    style={[styles.filter, request.filters.maxPrice === maxPrice && styles.filterSelected]}
                    onPress={() => {
                      setBrowse(true)
                      setRequest({ ...request, page: 1, filters: { ...request.filters, maxPrice } })
                    }}><Text style={styles.clearLabel}>{label}</Text></Pressable>
                ))}
                {(browse || categoryName) && <Pressable accessibilityRole="button" style={styles.shelfAction} onPress={showHome}>
                  <Text style={styles.clearLabel}>Voltar às prateleiras</Text>
                </Pressable>}
              </View>
            </>}
          </View>
        }
        ListEmptyComponent={home && books?.length && !error ? undefined : loading ? (
          <Status loading title="Carregando catálogo" />
        ) : error ? (
          <Status title="Catálogo indisponível" message={error} retry={retry} />
        ) : (
          <Status title="Nenhum livro encontrado" message={request.search
            ? 'Tente outro título, autor ou categoria.'
            : 'Os livros publicados aparecerão aqui.'} />
        )}
        ListFooterComponent={!home && books && books.length > 0 ? (
          <View style={styles.footer}>
            {error ? (
              <Status title="Consulta interrompida" message={error} retry={retry} />
            ) : loading && request.page > 1 ? (
              <Status title="Carregando mais livros" loading />
            ) : listing && listing.request.page < listing.lastPage && (
              <Pressable
                accessibilityRole="button"
                style={({ pressed }) => [styles.more, pressed && styles.pressed]}
                onPress={() => setRequest({ ...request, page: listing.request.page + 1 })}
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
  catalogShelf: { marginBottom: 10 },
  shelfTitle: { color: colors.cream, fontFamily: serif, fontSize: 25, flexShrink: 1 },
  shelfAction: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 6 },
  fadeLeft: { position: 'absolute', left: 0, top: 0, bottom: 22, width: 20 },
  fadeRight: { position: 'absolute', right: 0, top: 0, bottom: 22, width: 30 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  filter: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 16 },
  filterSelected: { borderColor: '#ab9abf', backgroundColor: colors.surface },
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
