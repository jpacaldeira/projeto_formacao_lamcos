import { useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react'
import { Link, Redirect, useLocalSearchParams } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../../lib/api'
import { getReadingAccess, libraryBookId, loadReaderAppearance, readerSurface, saveReaderAppearance, saveReadingPosition, type ReaderCommand, type ReaderTool, type ReaderSurfaceProps, type ReadingPosition } from '../../lib/reader'
import { useSession } from '../../lib/session'
import { ReaderSurface } from '../../ui/reader-surface'
import { Status } from '../../ui/status'
import { colors, layout } from '../../ui/theme'

type ProgressWrite = { location: ReadingPosition; capturedAt: string }
type ProgressState = 'idle' | 'saving' | 'saved' | 'failed'

type ToolButtons = Record<ReaderTool, RefObject<ComponentRef<typeof Pressable> | null>>

function ReaderHeader({ id, title, onTool, buttons }: {
  id?: number
  title?: string
  onTool?: (tool: ReaderTool) => void
  buttons?: ToolButtons
}) {
  const back = id ? { pathname: '/meus-livros/[id]' as const, params: { id: String(id) } } : '/biblioteca'
  return (
    <View style={styles.header}>
      <Link href={back} dismissTo asChild>
        <Pressable accessibilityRole="link" accessibilityLabel="Voltar ao livro" style={styles.control}>
          <View style={styles.chevron} />
        </Pressable>
      </Link>
      <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{title || 'Leitura'}</Text>
      {onTool && (
        <>
          <Pressable ref={buttons?.appearance} accessibilityRole="button" accessibilityLabel="Aparência da leitura" onPress={() => onTool('appearance')} style={styles.control}>
            <Text style={styles.appearance}>Aa</Text>
          </Pressable>
          <Pressable ref={buttons?.tools} accessibilityRole="button" accessibilityLabel="Ferramentas de leitura" onPress={() => onTool('tools')} style={styles.control}>
            <Text style={styles.more}>···</Text>
          </Pressable>
        </>
      )}
    </View>
  )
}

function ReadingContent({ id, title, token }: { id: number; title?: string; token: string }) {
  const { expireSession } = useSession()
  const [attempt, setAttempt] = useState(0)
  const [source, setSource] = useState<{ surface: Omit<ReaderSurfaceProps, 'onEvent'>; clockOffset: number }>()
  const [failure, setFailure] = useState<string>()
  const [warning, setWarning] = useState<string>()
  const [ready, setReady] = useState(false)
  const [command, setCommand] = useState<ReaderCommand>()
  const appearanceButton = useRef<ComponentRef<typeof Pressable>>(null)
  const toolsButton = useRef<ComponentRef<typeof Pressable>>(null)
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
    Promise.all([getReadingAccess(id, token, controller.signal), loadReaderAppearance()]).then(([access, appearance]) => {
      if (controller.signal.aborted) return
      const time = Date.parse(access.serverTime)
      setSource({
        surface: readerSurface(id, access, token, appearance),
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
    setReady(false)
    setCommand(undefined)
    setSource(undefined)
    setAttempt((value) => value + 1)
  }

  const buttons = { appearance: appearanceButton, tools: toolsButton }
  const header = <ReaderHeader id={id} title={title} buttons={buttons} onTool={ready && !failure
    ? (name) => setCommand({ kind: 'tool', name })
    : undefined} />
  if (failure) return <>{header}<Status title="Leitura indisponível" message={failure} retry={retry} /></>
  if (!source) return <>{header}<Status title="Abrindo o livro" loading /></>

  return (
    <>
      {header}
      <ReaderSurface
        command={command}
        key={attempt}
        {...source.surface}
        onEvent={(event) => {
          if (event.kind === 'ready') {
            setReady(true)
          } else if (event.kind === 'tool-closed') {
            if (command) buttons[command.name].current?.focus()
          } else if (event.kind === 'appearance') {
            void saveReaderAppearance(event.value).catch(() => setWarning('Não foi possível salvar a aparência no aparelho.'))
          } else if (event.kind === 'session-expired') {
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
      {progress === 'failed' ? (
        <Pressable accessibilityRole="button" style={styles.notice} onPress={() => {
          if (latest.current) void writePosition(latest.current)
        }}>
          <Text accessibilityRole="alert" style={styles.noticeText}>Progresso não salvo. Toque para tentar de novo.</Text>
        </Pressable>
      ) : warning ? (
        <Pressable accessibilityRole="button" style={styles.notice} onPress={() => setWarning(undefined)}>
          <Text accessibilityRole="alert" style={styles.noticeText}>{warning} · Fechar</Text>
        </Pressable>
      ) : progress !== 'idle' && (
        <Text accessibilityLiveRegion="polite" style={styles.hiddenStatus}>
          {progress === 'saving' ? 'Salvando progresso…' : 'Progresso salvo'}
        </Text>
      )}
    </>
  )
}

export default function ReaderScreen() {
  const { id: routeId, title } = useLocalSearchParams<{ id?: string; title?: string }>()
  const id = libraryBookId(routeId)
  const { session, restoring, restoreError, retryRestore } = useSession()
  if (!session && !restoring && !restoreError) return <Redirect href="/entrar" />

  return (
    <SafeAreaView style={layout.screen}>
      {(!session || !id) && <ReaderHeader id={id} title={title} />}
      {restoring ? <Status title="Recuperando sua sessão" loading />
        : restoreError ? <Status title="Sessão indisponível" message={restoreError} retry={retryRestore} />
          : session && id ? <ReadingContent key={id} id={id} title={title} token={session.token} />
            : <Status title="Livro inválido" message="Escolha uma edição em Meus livros." />}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 5, backgroundColor: colors.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  control: { width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  chevron: { width: 10, height: 10, borderLeftWidth: 2, borderBottomWidth: 2, borderColor: colors.cream, transform: [{ rotate: '45deg' }] },
  title: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '600', paddingEnd: 6 },
  appearance: { color: colors.cream, fontSize: 19, fontFamily: 'serif' },
  more: { color: colors.cream, fontSize: 26, lineHeight: 28, letterSpacing: 1 },
  notice: { position: 'absolute', zIndex: 2, top: '12%', alignSelf: 'center', width: '90%', maxWidth: 420, padding: 12, borderRadius: 10, backgroundColor: colors.recess, borderWidth: 1, borderColor: colors.line },
  noticeText: { color: colors.cream, textAlign: 'center', fontSize: 14 },
  hiddenStatus: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
})
