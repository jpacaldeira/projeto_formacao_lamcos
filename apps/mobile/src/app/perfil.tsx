import { useCallback, useState } from 'react'
import { Link, Redirect, useFocusEffect } from 'expo-router'
import { Pressable, ScrollView, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { Session } from '../lib/account'
import { ApiError } from '../lib/api'
import { bookAuthors, getBook, type Book } from '../lib/catalog'
import { getProfileLibrary } from '../lib/profile'
import { useSession } from '../lib/session'
import type { LibraryEntry } from '../lib/account'
import { checkoutStyles as shared } from '../ui/checkout'
import { ProfileView } from '../ui/profile'
import { Status } from '../ui/status'
import { layout } from '../ui/theme'

function MyProfile({ session }: { session: Session }) {
  const { user, token } = session
  const { expireSession } = useSession()
  const [library, setLibrary] = useState<LibraryEntry[]>()
  const [favorite, setFavorite] = useState<Book>()
  const [error, setError] = useState<string>()
  const [attempt, setAttempt] = useState(0)

  useFocusEffect(useCallback(() => {
    const controller = new AbortController()
    setError(undefined)
    getProfileLibrary(token, controller.signal).then((entries) => {
      if (!controller.signal.aborted) setLibrary(entries)
    }).catch((failure: unknown) => {
      if (controller.signal.aborted) return
      if (failure instanceof ApiError && failure.status === 401) void expireSession(token).catch(() => undefined)
      else setError(failure instanceof Error ? failure.message : 'Confira a conexão.')
    })
    if (user.favoriteBookId) {
      getBook(user.favoriteBookId, controller.signal).then((book) => {
        if (!controller.signal.aborted) setFavorite(book)
      }).catch(() => {
        if (!controller.signal.aborted) setFavorite(undefined)
      })
    }
    return () => controller.abort()
  }, [attempt, expireSession, token, user.favoriteBookId]))

  return (
    <>
      <ProfileView
        profile={{
          id: user.id, fullName: user.fullName || user.email, avatarUrl: user.avatarUrl, createdAt: user.createdAt,
          favoriteBook: favorite?.id === user.favoriteBookId ? favorite : null,
          favoriteAuthor: user.favoriteAuthorId && user.favoriteAuthorName
            ? { id: user.favoriteAuthorId, name: user.favoriteAuthorName } : null,
          readCount: library ? library.filter(({ progress }) => (progress?.percentage ?? 0) >= 100).length : null,
          reviews: (library ?? []).flatMap(({ book, review }) =>
            review ? [{ ...review, bookId: book.id, bookTitle: book.title, bookAuthor: bookAuthors(book) }] : []),
        }}
        owner={{ token, avatarVersion: user.updatedAt, isPublic: user.isPublic, books: library?.length ?? null, loading: !library && !error }}
      />
      {error && <Status title="Biblioteca indisponível" message={error} retry={() => setAttempt((value) => value + 1)} />}
    </>
  )
}

export default function ProfileScreen() {
  const { session, restoring, restoreError, retryRestore } = useSession()
  if (!session && !restoring && !restoreError) return <Redirect href={{ pathname: '/entrar', params: { next: 'perfil' } }} />
  return (
    <SafeAreaView style={layout.screen}>
      <ScrollView contentContainerStyle={[layout.frame, shared.content]}>
        <Link href="/" dismissTo asChild>
          <Pressable accessibilityRole="link" style={shared.back}><Text style={shared.linkText}>‹  Catálogo</Text></Pressable>
        </Link>
        {session ? <MyProfile key={session.user.id} session={session} /> : restoreError
          ? <Status title="Sessão indisponível" message={restoreError} retry={retryRestore} />
          : <Status title="Recuperando sua sessão" loading />}
      </ScrollView>
    </SafeAreaView>
  )
}
