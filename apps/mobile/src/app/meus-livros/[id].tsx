import { useCallback, useState } from 'react'
import { Link, Redirect, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { LibraryEntry } from '../../lib/account'
import { ApiError } from '../../lib/api'
import { bookAuthors } from '../../lib/catalog'
import { getLibraryBook, libraryBookId } from '../../lib/reader'
import { useSession } from '../../lib/session'
import { ReviewEditor } from '../../ui/reviews'
import { BookCover } from '../../ui/book-cover'
import { Status } from '../../ui/status'
import { colors, layout, serif } from '../../ui/theme'

function OwnedBook({ id, token }: { id: number; token: string }) {
  const { expireSession, session } = useSession()
  const [attempt, setAttempt] = useState(0)
  const [entry, setEntry] = useState<LibraryEntry>()
  const [error, setError] = useState<string>()

  useFocusEffect(useCallback(() => {
    const controller = new AbortController()
    setError(undefined)
    getLibraryBook(id, token, controller.signal).then((value) => {
      if (!controller.signal.aborted) setEntry(value)
    }).catch((failure: unknown) => {
      if (controller.signal.aborted) return
      if (failure instanceof ApiError && failure.status === 401) {
        void expireSession(token).catch(() => undefined)
        return
      }
      setError(failure instanceof Error ? failure.message : 'Tente abrir o livro novamente.')
    })
    return () => controller.abort()
  }, [attempt, expireSession, id, token]))

  if (error) return <Status title="Livro indisponível" message={error} retry={() => setAttempt((value) => value + 1)} />
  if (!entry) return <Status title="Carregando o livro" loading />
  const { book, progress } = entry
  const percent = progress?.percentage ?? 0

  return (
    <>
      <View style={styles.edition}>
        <BookCover book={book} style={styles.cover} />
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>{book.title}</Text>
          <Text style={styles.author}>{bookAuthors(book)}</Text>
          {book.format && <Text style={styles.detail}>{book.format.toUpperCase()}</Text>}
          {progress && <Text style={styles.detail}>{Math.round(percent)}% lido</Text>}
        </View>
      </View>
      {book.accessSuspended || !book.hasEbook ? (
        <Text accessibilityRole="alert" style={styles.notice}>
          {book.accessSuspended ? 'O acesso a este livro está suspenso.' : 'O arquivo desta edição está indisponível.'}
        </Text>
      ) : (
        <Link href={{ pathname: '/leitura/[id]', params: { id: String(id), title: book.title } }} asChild>
          <Pressable accessibilityRole="link" style={({ pressed }) => [styles.read, pressed && styles.pressed]}>
            <Text style={styles.readText}>{progress ? 'Continuar leitura' : 'Ler livro'}</Text>
          </Pressable>
        </Link>
      )}
      {Boolean(book.synopsis) && <Text style={styles.synopsis}>{book.synopsis}</Text>}
      {session?.user.role === 'reader' && <ReviewEditor bookId={id} token={token} />}
    </>
  )
}

export default function LibraryBookScreen() {
  const { id: routeId } = useLocalSearchParams<{ id?: string }>()
  const id = libraryBookId(routeId)
  const { session, restoring, restoreError, retryRestore } = useSession()
  if (!session && !restoring && !restoreError) return <Redirect href="/entrar" />

  return (
    <SafeAreaView style={layout.screen}>
      <ScrollView contentContainerStyle={[layout.frame, styles.content]}>
        <Link href="/biblioteca" dismissTo asChild>
          <Pressable accessibilityRole="link" style={styles.back}>
            <Text style={styles.backText}>‹  Meus livros</Text>
          </Pressable>
        </Link>
        {restoring ? <Status title="Recuperando sua sessão" loading />
          : restoreError ? <Status title="Sessão indisponível" message={restoreError} retry={retryRestore} />
            : session && id ? <OwnedBook key={id} id={id} token={session.token} />
              : <Status title="Livro inválido" message="Escolha um título em Meus livros." />}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  content: { maxWidth: 620, paddingBottom: 32, gap: 22 },
  back: { minHeight: 48, alignSelf: 'flex-start', justifyContent: 'center', paddingEnd: 12 },
  backText: { color: colors.cream, fontWeight: '600', fontSize: 15 },
  edition: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  cover: { width: '35%', maxWidth: 154, flexShrink: 0 },
  heading: { flex: 1, gap: 7 },
  title: { color: colors.cream, fontFamily: serif, fontSize: 29, lineHeight: 34, letterSpacing: -0.5 },
  author: { color: colors.text, fontSize: 15, lineHeight: 21 },
  detail: { color: colors.muted, fontSize: 14 },
  notice: { color: colors.error, fontSize: 15, lineHeight: 22 },
  synopsis: { color: colors.muted, fontSize: 16, lineHeight: 24 },
  read: { minHeight: 52, backgroundColor: colors.cream, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  readText: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.84 },
})
