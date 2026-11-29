import { useEffect, useRef, useState } from 'react'
import { Link, Redirect, useLocalSearchParams } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../../lib/api'
import { getReadingAccess, libraryBookId, readerSurface, saveReadingPosition, type ReaderSurfaceProps, type ReadingPosition } from '../../lib/reader'
import { useSession } from '../../lib/session'
import { ReaderSurface } from '../../ui/reader-surface'
import { Status } from '../../ui/status'
import { colors, layout } from '../../ui/theme'

type ProgressWrite = { location: ReadingPosition; capturedAt: string }
type ProgressState = 'idle' | 'saving' | 'saved' | 'failed'

function ReadingContent({ id, token }: { id: number; token: string }) {
  const { expireSession } = useSession()
  const [attempt, setAttempt] = useState(0)
  const [source, setSource] = useState<{ surface: Omit<ReaderSurfaceProps, 'onEvent'>; clockOffset: number }>()
  const [failure, setFailure] = useState<string>()
  const [warning, setWarning] = useState<string>()
  const [progress, setProgress] = useState<ProgressState>('idle')
  const latest = useRef<ProgressWrite | null>(null)
  const lastTimestamp = useRef(0)
  const writeSequence = useRef(0)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    getReadingAccess(id, token, controller.signal).then((access) => {
      if (controller.signal.aborted) return
      const time = Date.parse(access.serverTime)
      setSource({
        surface: readerSurface(id, access, token),
        clockOffset: Number.isFinite(time) ? time - Date.now() : 0,
      })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && error.status === 401) {
        void expireSession(token).catch(() => undefined)
        return
      }
      setFailure(error instanceof Error ? error.message : 'Tente abrir o livro novamente.')
    })
    return () => controller.abort()
  }, [attempt, expireSession, id, token])

  async function writePosition(write: ProgressWrite) {
    const sequence = ++writeSequence.current
    setProgress('saving')
    try {
      await saveReadingPosition(id, token, write.location, write.capturedAt)
      if (mounted.current && sequence === writeSequence.current) setProgress('saved')
    } catch (error) {
      if (!mounted.current || sequence !== writeSequence.current) return
      if (error instanceof ApiError && error.status === 401) {
        void expireSession(token).catch(() => undefined)
        return
      }
      setProgress('failed')
    }
  }

  const retry = () => {
    setFailure(undefined)
    setWarning(undefined)
    setSource(undefined)
    setAttempt((value) => value + 1)
  }

  if (failure) return <Status title="Leitura indisponível" message={failure} retry={retry} />
  if (!source) return <Status title="Abrindo o livro" loading />

  return (
    <>
      {warning && <Text accessibilityRole="alert" style={styles.sync}>{warning}</Text>}
      <ReaderSurface
        key={attempt}
        {...source.surface}
        onEvent={(event) => {
          if (event.kind === 'session-expired') {
            void expireSession(token).catch(() => undefined)
          } else if (event.kind === 'error') {
            setFailure(event.message)
          } else if (event.kind === 'warning') {
            setWarning(event.message)
          } else if (event.kind === 'location' && event.position !== latest.current?.location.position) {
            const time = Math.max(Date.now() + source.clockOffset, lastTimestamp.current + 1)
            lastTimestamp.current = time
            const write = {
              location: { position: event.position, percentage: event.percentage },
              capturedAt: new Date(time).toISOString(),
            }
            latest.current = write
            void writePosition(write)
          }
        }}
      />
      <View style={styles.syncSlot}>
        {progress === 'failed' ? (
          <Pressable accessibilityRole="button" style={styles.retry} onPress={() => {
            if (latest.current) void writePosition(latest.current)
          }}>
            <Text accessibilityRole="alert" style={styles.sync}>Tentar salvar o progresso novamente</Text>
          </Pressable>
        ) : progress !== 'idle' && (
          <Text accessibilityLiveRegion="polite" style={styles.sync}>
            {progress === 'saving' ? 'Salvando progresso…' : 'Progresso salvo'}
          </Text>
        )}
      </View>
    </>
  )
}

export default function ReaderScreen() {
  const { id: routeId, title } = useLocalSearchParams<{ id?: string; title?: string }>()
  const id = libraryBookId(routeId)
  const { session, restoring, restoreError, retryRestore } = useSession()
  if (!session && !restoring && !restoreError) return <Redirect href="/entrar" />

  const back = id ? { pathname: '/meus-livros/[id]' as const, params: { id: String(id) } } : '/biblioteca'
  return (
    <SafeAreaView style={layout.screen}>
      <View style={styles.header}>
        <Link href={back} dismissTo asChild>
          <Pressable accessibilityRole="link" accessibilityLabel="Voltar ao livro" style={styles.back}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
        </Link>
        <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{title || 'Leitura'}</Text>
      </View>
      {restoring ? <Status title="Recuperando sua sessão" loading />
        : restoreError ? <Status title="Sessão indisponível" message={restoreError} retry={retryRestore} />
          : session && id ? <ReadingContent key={id} id={id} token={session.token} />
            : <Status title="Livro inválido" message="Escolha uma edição em Meus livros." />}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, borderBottomWidth: 1, borderColor: colors.line },
  back: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  backText: { color: colors.cream, fontSize: 34, lineHeight: 37 },
  title: { flex: 1, color: colors.cream, fontSize: 16, fontWeight: '600', paddingEnd: 12 },
  sync: { color: colors.muted, textAlign: 'center', fontSize: 13, paddingVertical: 5, paddingHorizontal: 10 },
  syncSlot: { minHeight: 48, justifyContent: 'center' },
  retry: { minHeight: 48, justifyContent: 'center', backgroundColor: colors.surface },
})
