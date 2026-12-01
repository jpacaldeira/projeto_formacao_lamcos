import { useCallback, useState } from 'react'
import { Link, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getOwnedBooks, type LibraryEntry } from '../../lib/account'
import { ApiError } from '../../lib/api'
import { useSession } from '../../lib/session'
import { BookReviews } from '../../ui/reviews'
import { cartLimit, useCart } from '../../lib/cart'
import { bookAuthors, bookPrice, bookRating, getBook, type Book } from '../../lib/catalog'
import { BookCover } from '../../ui/book-cover'
import { checkoutStyles as checkout } from '../../ui/checkout'
import { Status } from '../../ui/status'
import { colors, layout, serif } from '../../ui/theme'
import { MotionPressable } from '../../ui/motion'

type BookResult = { book: Book } | { error: string }

function BookDetail({ id }: { id: number }) {
  const { bookIds, add, ready, readError } = useCart()
  const router = useRouter()
  const { width, fontScale } = useWindowDimensions()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<BookResult>()
  const { session, restoring, restoreError, expireSession, retryRestore } = useSession()
  const token = session?.token
  const [license, setLicense] = useState<{ token: string; entry?: LibraryEntry; error?: string }>()
  const [licenseAttempt, setLicenseAttempt] = useState(0)
  useFocusEffect(useCallback(() => {
    if (!token || !Number.isSafeInteger(id) || id < 1) return
    const controller = new AbortController()
    setLicense(undefined)
    getOwnedBooks(token, [id], controller.signal).then((owned) => {
      if (!controller.signal.aborted) setLicense({ token, entry: owned.get(id) })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && error.status === 401) void expireSession(token).catch(() => undefined)
      else setLicense({ token, error: error instanceof Error ? error.message : 'Confira a conexão.' })
    })
    return () => controller.abort()
  }, [expireSession, id, licenseAttempt, token]))

  useFocusEffect(useCallback(() => {
    if (!Number.isSafeInteger(id) || id < 1) return
    const controller = new AbortController()
    getBook(id, controller.signal)
      .then((book) => {
        if (!controller.signal.aborted) setResult({ book })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setResult({ error: error instanceof Error ? error.message : 'Confira a conexão e tente novamente.' })
      })
    return () => controller.abort()
  }, [id, attempt]))

  if (!Number.isSafeInteger(id) || id < 1) return <Status title="Livro indisponível" />
  if (!result) return <Status title="Carregando livro" loading />
  if ('error' in result) {
    return <Status title="Não foi possível carregar o livro" message={result.error} retry={() => {
      setResult(undefined)
      setAttempt((current) => current + 1)
    }} />
  }
  const { book } = result
  const inCart = bookIds.includes(id)
  const check = token && license?.token === token ? license : undefined
  const owned = check?.entry
  const checking = restoring || Boolean(token && !check)
  const canAdd = ready && bookIds.length < cartLimit
  const stacked = fontScale >= 1.45 || width < 340
  const specification = [
    ...(book.format ? [{ label: 'Formato', value: book.format.toUpperCase() }] : []),
    { label: 'Páginas', value: String(book.pageCount) },
    { label: 'Idioma', value: book.language },
    { label: 'Publicação', value: String(book.publicationYear) },
    { label: 'Editora', value: book.publisher },
    ...(book.isbn ? [{ label: 'ISBN', value: book.isbn }] : []),
  ]

  return (
    <ScrollView contentContainerStyle={[layout.frame, styles.content]}>
      <View style={[styles.identity, stacked && styles.identityStacked]}>
        <BookCover book={book} style={{ width: width >= 650 ? 200 : 116 }} />
        <View style={styles.identityCopy}>
          <Text accessibilityRole="header" style={styles.title}>{book.title}</Text>
          {book.subtitle && <Text style={styles.subtitle}>{book.subtitle}</Text>}
          <Text style={styles.authors}>{bookAuthors(book)}</Text>
          {book.categories.length > 0 && (
            <Text style={styles.category}>{book.categories.map(({ name }) => name).join(' · ')}</Text>
          )}
          {book.averageRating !== null && (
            <Text style={styles.rating}>Nota {bookRating(book.averageRating)}</Text>
          )}
        </View>
      </View>
      {!owned && !checking && !check?.error && !restoreError && (
        <View style={styles.offer}>
          <Text style={styles.digital}>Edição digital</Text>
          <Text style={styles.price}>{bookPrice(book)}</Text>
        </View>
      )}
      <View style={styles.buy}>
        {owned ? (
          <Link href={{ pathname: '/meus-livros/[id]', params: { id: String(id) } }} asChild>
            <MotionPressable accessibilityRole="link" style={checkout.primary}>
              <Text style={checkout.primaryText}>Ver na biblioteca</Text>
            </MotionPressable>
          </Link>
        ) : checking ? (
          <Text accessibilityLiveRegion="polite" style={checkout.muted}>Conferindo sua biblioteca…</Text>
        ) : check?.error || restoreError ? (
          <Status title="Não foi possível conferir o acesso" message={check?.error ?? restoreError ?? undefined}
            retry={restoreError ? retryRestore : () => setLicenseAttempt((value) => value + 1)} />
        ) : inCart ? (
          <Link href="/carrinho" asChild>
            <MotionPressable accessibilityRole="link" style={checkout.primary}>
              <Text style={checkout.primaryText}>Ver carrinho</Text>
            </MotionPressable>
          </Link>
        ) : readError && book.hasEbook ? (
          <Link href="/carrinho" asChild>
            <MotionPressable accessibilityRole="link" style={checkout.secondary}>
              <Text style={checkout.linkText}>Recuperar carrinho</Text>
            </MotionPressable>
          </Link>
        ) : book.hasEbook ? (
          <>
            <MotionPressable accessibilityRole="button" disabled={!canAdd} onPress={() => add(id)}
              style={[checkout.secondary, !canAdd && checkout.disabled]}>
              <Text style={checkout.linkText}>{bookIds.length >= cartLimit ? 'Carrinho cheio' : 'Adicionar ao carrinho'}</Text>
            </MotionPressable>
            {canAdd && <MotionPressable accessibilityRole="button" style={checkout.primary}
              onPress={() => { add(id); router.push('/carrinho') }}>
              <Text style={checkout.primaryText}>Comprar agora</Text>
            </MotionPressable>}
          </>
        ) : <Text style={checkout.muted}>Arquivo indisponível para compra.</Text>}
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Sinopse</Text>
        <Text style={styles.description}>{book.synopsis || 'Sinopse indisponível.'}</Text>
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Detalhes da edição</Text>
        <View style={styles.specification}>
          {specification.map(({ label, value }) => (
            <View key={label} style={styles.specificationItem}>
              <Text style={styles.digital}>{label}</Text>
              <Text style={styles.specificationValue}>{value}</Text>
            </View>
          ))}
        </View>
      </View>
      <BookReviews bookId={id} />
    </ScrollView>
  )
}

export default function BookScreen() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const bookId = /^\d+$/.test(id ?? '') ? Number(id) : 0
  return (
    <SafeAreaView style={layout.screen}>
      <View style={[layout.frame, styles.navigation]}>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          onPress={() => router.canGoBack() ? router.back() : router.replace('/')}
        >
          <Text style={styles.backLabel}>Voltar ao catálogo</Text>
        </Pressable>
      </View>
      <BookDetail key={bookId} id={bookId} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  navigation: { minHeight: 53, flexDirection: 'row', alignItems: 'center' },
  back: { minHeight: 48, paddingRight: 16, justifyContent: 'center' },
  backLabel: { color: colors.cream, fontWeight: '600', fontSize: 15 },
  pressed: { opacity: 0.8 },
  content: { maxWidth: 780, paddingTop: 14, paddingBottom: 38 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  identityStacked: { flexDirection: 'column', alignItems: 'stretch' },
  identityCopy: { flex: 1, minWidth: 0, gap: 6 },
  title: { fontFamily: serif, fontSize: 34, color: colors.cream, letterSpacing: -0.6 },
  subtitle: { fontFamily: serif, fontSize: 19, color: colors.text },
  authors: { fontSize: 15, lineHeight: 21, color: colors.text },
  category: { fontSize: 13, lineHeight: 19, color: colors.muted, marginTop: 3 },
  rating: { fontSize: 14, color: colors.cream, fontWeight: '600', marginTop: 3 },
  offer: {
    marginTop: 23, minHeight: 61, paddingHorizontal: 14, paddingVertical: 10,
    backgroundColor: colors.surface, borderRadius: 12, alignItems: 'center',
    flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6,
  },
  buy: { marginTop: 12, gap: 8 },
  digital: { color: colors.muted, fontSize: 13 },
  price: { color: colors.cream, fontWeight: '700', fontSize: 23 },
  section: { marginTop: 23, borderTopWidth: 1, borderColor: colors.line, paddingTop: 18, gap: 10 },
  sectionTitle: { color: colors.cream, fontFamily: serif, fontSize: 24 },
  description: { color: colors.text, fontSize: 16, lineHeight: 25 },
  specification: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  specificationItem: { flexGrow: 1, flexBasis: '42%', gap: 4 },
  specificationValue: { color: colors.text, fontSize: 15, lineHeight: 21 },
})
