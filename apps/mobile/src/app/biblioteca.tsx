import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Redirect, useFocusEffect } from 'expo-router'
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { getLibrary, type LibraryEntry, type Session } from '../lib/account'
import { ApiError } from '../lib/api'
import { bookAuthors } from '../lib/catalog'
import { useSession } from '../lib/session'
import { BookCover } from '../ui/book-cover'
import { Status } from '../ui/status'
import { colors, layout, serif } from '../ui/theme'
import { MotionPressable } from '../ui/motion'

type Request = { page: number }
type Result = { request: Request; entries: LibraryEntry[]; lastPage: number }

function readingStatus({ book, progress }: LibraryEntry) {
  if (book.accessSuspended) return 'Acesso suspenso'
  const percentage = progress?.percentage ?? 0
  if (percentage >= 100) return 'Concluído'
  if (percentage > 0) return Math.round(percentage) + '% lido'
  return 'Leitura não iniciada'
}

function LibraryList({ session }: { session: Session }) {
  const { expireSession, signOut } = useSession()
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const frameWidth = Math.min(width - insets.left - insets.right, 720) - 40
  const columns = frameWidth >= 450 ? 3 : 2
  const gap = 14
  const cardWidth = (frameWidth - (columns - 1) * gap) / columns
  const [request, setRequest] = useState<Request>({ page: 1 })
  const [result, setResult] = useState<Result>()
  const [failure, setFailure] = useState<{ request: Request; message: string }>()
  const [leaving, setLeaving] = useState(false)
  const [logoutError, setLogoutError] = useState<string>()
  const visited = useRef(false)

  useFocusEffect(useCallback(() => {
    if (visited.current) setRequest({ page: 1 })
    visited.current = true
  }, []))

  useEffect(() => {
    const controller = new AbortController()
    getLibrary(session.token, request.page, controller.signal)
      .then(({ data, metadata }) => {
        if (controller.signal.aborted) return
        setResult((current) => {
          const previous = request.page > 1 ? current?.entries ?? [] : []
          const entries = new Map([...previous, ...data].map((entry) => [entry.id, entry]))
          return { request, entries: [...entries.values()], lastPage: metadata.lastPage }
        })
      })
      .catch(async (error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof ApiError && error.status === 401) {
          try {
            await expireSession(session.token)
          } catch {
            setFailure({ request, message: 'Sessão expirada. Tente sair da conta e entrar novamente.' })
          }
          return
        }
        const message = error instanceof Error ? error.message : 'Confira a conexão e tente novamente.'
        setFailure({ request, message })
      })
    return () => controller.abort()
  }, [expireSession, request, session.token])

  async function leave() {
    setLeaving(true)
    setLogoutError(undefined)
    try {
      await signOut()
    } catch {
      setLogoutError('Não foi possível encerrar a sessão. Tente novamente.')
    } finally {
      setLeaving(false)
    }
  }

  const entries = result?.entries ?? []
  const error = failure?.request === request ? failure.message : undefined
  const loading = result?.request !== request && !error
  const retry = () => setRequest({ ...request })

  return (
    <FlatList
      key={columns}
      data={entries}
      numColumns={columns}
      columnWrapperStyle={{ gap }}
      keyExtractor={(entry) => String(entry.id)}
      contentContainerStyle={[layout.frame, styles.content]}
      onRefresh={() => setRequest({ page: 1 })}
      refreshing={Boolean(result && loading && request.page === 1)}
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.toolbar}>
            <Link href="/" asChild>
              <Pressable accessibilityRole="link" style={styles.action}>
                <Text style={styles.actionText}>‹  Catálogo</Text>
              </Pressable>
            </Link>
            <Link href="/conta" asChild>
              <Pressable accessibilityRole="link" style={styles.action}>
                <Text style={styles.actionText}>Minha conta</Text>
              </Pressable>
            </Link>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: leaving, busy: leaving }}
              disabled={leaving}
              onPress={() => void leave()}
              style={styles.action}
            >
              <Text style={styles.actionText}>{leaving ? 'Saindo…' : 'Sair'}</Text>
            </Pressable>
          </View>
          <Text accessibilityRole="header" style={styles.title}>Meus livros</Text>
          <Text style={styles.account}>{session.user.fullName || session.user.email}</Text>
          {logoutError && <Text accessibilityRole="alert" style={styles.error}>{logoutError}</Text>}
        </View>
      }
      renderItem={({ item }) => (
        <Link href={{ pathname: '/meus-livros/[id]', params: { id: String(item.book.id) } }} asChild>
          <MotionPressable accessibilityRole="link" style={StyleSheet.flatten([styles.entry, { width: cardWidth }])} android_ripple={{ color: '#fff5d61a' }}>
            <BookCover book={item.book} />
            <View style={styles.entryCopy}>
              <Text style={styles.bookTitle} numberOfLines={2}>{item.book.title}</Text>
              <Text style={styles.author} numberOfLines={2}>{bookAuthors(item.book)}</Text>
              <View style={styles.metadata}>
                {item.book.format && <Text style={styles.format}>{item.book.format.toUpperCase()}</Text>}
                <Text style={[styles.progress, item.book.accessSuspended && styles.error]}>{readingStatus(item)}</Text>
              </View>
            </View>
          </MotionPressable>
        </Link>
      )}
      ListEmptyComponent={loading ? (
        <Status title="Carregando sua biblioteca" loading />
      ) : error ? (
        <Status title="Biblioteca indisponível" message={error} retry={retry} />
      ) : (
        <View style={styles.empty}>
          <Status title="Sua biblioteca está vazia" message="Os livros da sua conta aparecerão aqui." />
          <Link href="/" asChild>
            <MotionPressable accessibilityRole="link" style={styles.more}>
              <Text style={styles.actionText}>Ver catálogo</Text>
            </MotionPressable>
          </Link>
        </View>
      )}
      ListFooterComponent={entries.length > 0 ? (
        <View style={styles.footer}>
          {error ? (
            <Status title="Consulta interrompida" message={error} retry={retry} />
          ) : loading && request.page > 1 ? (
            <Status title="Carregando mais livros" loading />
          ) : result && request.page < result.lastPage && (
            <MotionPressable accessibilityRole="button" onPress={() => setRequest({ page: request.page + 1 })} style={styles.more}>
              <Text style={styles.actionText}>Carregar mais livros</Text>
            </MotionPressable>
          )}
        </View>
      ) : undefined}
    />
  )
}

export default function LibraryScreen() {
  const { session, restoring, restoreError, retryRestore } = useSession()
  if (!session && !restoring && !restoreError) return <Redirect href="/entrar" />

  return (
    <SafeAreaView style={layout.screen}>
      {session ? (
        <LibraryList key={session.user.id} session={session} />
      ) : (
        <View style={layout.frame}>
          <Link href="/" asChild>
            <Pressable accessibilityRole="link" style={styles.action}>
              <Text style={styles.actionText}>‹  Catálogo</Text>
            </Pressable>
          </Link>
          {restoring
            ? <Status title="Recuperando sua sessão" loading />
            : <Status title="Sessão indisponível" message={restoreError ?? undefined} retry={retryRestore} />}
        </View>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  content: { maxWidth: 720, paddingBottom: 28 },
  header: { marginBottom: 16 },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 16 },
  action: { minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'flex-start' },
  actionText: { color: colors.cream, fontSize: 15, fontWeight: '600' },
  title: { color: colors.cream, fontFamily: serif, fontSize: 36, letterSpacing: -0.6 },
  account: { color: colors.muted, fontSize: 15, marginTop: 6 },
  entry: { alignItems: 'stretch', gap: 8, marginBottom: 20 },
  entryCopy: { minWidth: 0, gap: 4, paddingHorizontal: 2 },
  bookTitle: { color: colors.cream, fontSize: 15, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  author: { color: colors.muted, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  metadata: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4 },
  format: { color: colors.muted, fontSize: 12, fontWeight: '600', letterSpacing: 0.35 },
  progress: { color: colors.text, fontSize: 13, lineHeight: 19 },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
  footer: { alignItems: 'center' },
  empty: { alignItems: 'center' },
  more: {
    justifyContent: 'center', minHeight: 48, marginTop: 10, paddingHorizontal: 16,
    borderRadius: 12, borderWidth: 1, borderColor: colors.line,
  },
})
