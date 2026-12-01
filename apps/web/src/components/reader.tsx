'use client'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  List,
  Search,
  Bookmark,
  NotebookPen,
  Maximize2,
  Minimize2,
  Focus,
  Ellipsis,
  ChevronLeft,
  ChevronRight,
  X,
  Trash2,
} from 'lucide-react'
import type { Book } from '@/lib/books'
import { pdfPosition } from '@/lib/document-highlights'
import { readerSelection, readerTextSize, type ReaderPreferences, type ReaderTheme } from '@/lib/demo-state'
import { api, payload, listAll, getSessionGeneration } from '@/lib/api-client'
import { useStore } from './store-provider'
import { Button } from './ui/button'
import { Input } from './ui/input'
import {
  LocalDocument,
  pageAtPercentage,
  type RemoteDocument,
  type DocumentControls,
  type DocumentEntry,
  type DocumentPosition,
} from './local-document'

const panelTitles = {
  contents: 'Sumário',
  search: 'Buscar no livro',
  notes: 'Notas e marcadores',
  appearance: 'Aparência',
  tools: 'Ferramentas',
}
type Panel = keyof typeof panelTitles | null
type ProgressResponse = {
  position: string
  percentage: number
  updatedAt: string
  lastDevice?: string
}
type AccessResponse = {
  url: string
  format: string
  progress: ProgressResponse | null
  serverTime?: string
}
type Annotation = {
  id: number
  type: 'bookmark' | 'highlight'
  startPosition: string
  endPosition: string | null
  color: string
  note: string | null
  highlightedText: string | null
  updatedAt: string
}
type PendingProgress = {
  key: string
  userId: number
  bookId: number
  value: {
    position: string
    percentage: number
    lastDevice: 'web'
    capturedAt: string
  }
}
const themes: { id: ReaderTheme; name: string }[] = [
  { id: 'paper', name: 'Papel' },
  { id: 'blue', name: 'Orelha' },
  { id: 'white', name: 'Branco' },
  { id: 'black', name: 'Preto' },
]
const message = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback
function positionLabel(value: string) {
  const pdf = pdfPosition(value)
  return pdf ? `Página ${pdf.page}` : 'Posição no EPUB'
}

export function Reader({ book, restart = false }: { book?: Book; restart?: boolean }) {
  const { state, setState, notify, ready } = useStore()
  const [panel, setPanel] = useState<Panel>(null)
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  const [focus, setFocus] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenAvailable, setFullscreenAvailable] = useState(false)
  const [remote, setRemote] = useState<RemoteDocument & { ownerKey: string }>()
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [engineError, setEngineError] = useState('')
  const [openAttempt, setOpenAttempt] = useState(0)
  const [position, setPosition] = useState<DocumentPosition | null>(null)
  const [seekPreview, setSeekPreview] = useState<number | null>(null)
  const [contents, setContents] = useState<DocumentEntry[]>([])
  const [matches, setMatches] = useState<DocumentEntry[]>([])
  const [searchBusy, setSearchBusy] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const highlights = useMemo(() => annotations.filter((item) => item.type === 'highlight'), [annotations])
  const [annotationsError, setAnnotationsError] = useState('')
  const [annotationsLoading, setAnnotationsLoading] = useState(false)
  const [annotationBusy, setAnnotationBusy] = useState(false)
  const [editingNote, setEditingNote] = useState<number | null>(null)
  const [syncStatus, setSyncStatus] = useState<
    'idle' | 'pending' | 'saving' | 'saved' | 'error' | 'conflict'
  >('idle')
  const [serverPosition, setServerPosition] = useState<string | null>(null)
  const shell = useRef<HTMLElement>(null)
  const readingContent = useRef<HTMLElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const panelRef = useRef<HTMLElement>(null)
  const controls = useRef<DocumentControls | null>(null)
  const seekPointer = useRef<number | null>(null)
  const seekRevision = useRef(0)
  const lastCapturedAt = useRef(0)
  const serverClockOffset = useRef(0)
  const pending = useRef<PendingProgress | null>(null)
  const saving = useRef<PendingProgress | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastPosition = useRef<DocumentPosition | null>(null)
  const restartHandled = useRef('')
  const mounted = useRef(true)
  const preferences = state.reader
  const visiblePercentage = seekPreview ?? position?.percentage ?? 0
  const visiblePage = position && (seekPreview === null
    ? position.page
    : pageAtPercentage(position.totalPages, seekPreview))
  const userId = state.userId
  const bookId = book?.id
  const publicationPages = book?.pages
  const allowed = !book || state.owned.includes(book.id)
  const key = `${userId ?? 'guest'}:${bookId ?? 'local'}`
  const identity = useRef(key)
  identity.current = key
  const isBookmarked =
    !!position &&
    annotations.some((item) => item.type === 'bookmark' && item.startPosition === position.position)

  const cacheProgress = useCallback(
    (owner: number, id: number, progress: ProgressResponse) => {
      setState((s) => {
        if (s.userId !== owner) return s
        const updatedAt = Date.parse(progress.updatedAt) || 0
        if ((s.progress[id]?.updatedAt ?? 0) > updatedAt) return s
        const pdfPage = /^page:(\d+)$/.exec(progress.position)
        return {
          ...s,
          progress: {
            ...s.progress,
            [id]: {
              position: progress.position,
              page: pdfPage ? Number(pdfPage[1]) - 1 : 0,
              percentage: Number(progress.percentage),
              updatedAt,
            },
          },
        }
      })
    },
    [setState],
  )
  const flush = useCallback(
    async (keepalive = false): Promise<void> => {
      const item = pending.current
      if (
        !item ||
        identity.current !== item.key ||
        (saving.current && (!keepalive || saving.current === item))
      )
        return
      if (timer.current) clearTimeout(timer.current)
      saving.current = item
      if (mounted.current) setSyncStatus('saving')
      try {
        const response = payload<ProgressResponse>(
          await api(`/library/${item.bookId}/progress`, {
            method: 'PUT',
            json: item.value,
            keepalive,
          }),
        )
        if (identity.current !== item.key) return
        cacheProgress(item.userId, item.bookId, response)
        if (pending.current !== item) return
        pending.current = null
        const conflict = response.position !== item.value.position
        if (mounted.current) {
          setServerPosition(conflict ? response.position : null)
          setSyncStatus(conflict ? 'conflict' : 'saved')
        }
      } catch {
        if (identity.current === item.key && mounted.current && pending.current === item)
          setSyncStatus('error')
      } finally {
        if (saving.current === item) saving.current = null
        // A later movement captured while the request was in flight must still be saved.
        if (
          pending.current &&
          identity.current === pending.current.key &&
          pending.current !== item &&
          mounted.current
        ) {
          if (timer.current) clearTimeout(timer.current)
          timer.current = setTimeout(() => void flush(), 700)
        }
      }
    },
    [cacheProgress],
  )

  function captureWriteTime(previous = 0) {
    const instant = Math.max(Date.now() + serverClockOffset.current, lastCapturedAt.current + 1, previous + 1)
    lastCapturedAt.current = instant
    return new Date(instant).toISOString()
  }

  function moved(next: DocumentPosition) {
    if (!book) {
      setPosition(next)
      const focused = document.activeElement
      if (focused instanceof HTMLInputElement && focused.type === 'file')
        readingContent.current?.focus({ preventScroll: true })
      return
    }
    if (!bookId || userId == null || !allowed || remote?.ownerKey !== key) return
    const previous = lastPosition.current
    lastPosition.current = next
    setPosition(next)
    if (next.repaginated) return
    if (next.restored && (!restart || restartHandled.current === key)) return
    if (next.restored && restart) restartHandled.current = key
    if (
      !next.restored &&
      previous?.position === next.position &&
      previous.percentage === next.percentage
    )
      return
    const percentage = next.restored && restart ? 0 : next.percentage
    if (percentage !== next.percentage) setPosition({ ...next, percentage, page: 1 })
    pending.current = {
      key,
      userId,
      bookId,
      value: {
        position: next.position,
        percentage,
        lastDevice: 'web',
        capturedAt: captureWriteTime(),
      },
    }
    setSyncStatus('pending')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => void flush(), 700)
  }

  useEffect(() => {
    mounted.current = true
    const leave = () => {
      void flush(true)
    }
    const hide = () => {
      if (document.visibilityState === 'hidden') leave()
    }
    window.addEventListener('pagehide', leave)
    document.addEventListener('visibilitychange', hide)
    return () => {
      mounted.current = false
      if (timer.current) clearTimeout(timer.current)
      void flush(true)
      window.removeEventListener('pagehide', leave)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [flush])

  useEffect(() => {
    if (!ready || !bookId || userId == null || !allowed) return
    const activeKey = key
    const abort = new AbortController()
    let active = true
    setLoading(true)
    setLoadError('')
    setEngineError('')
    setRemote(undefined)
    setPosition(null)
    setContents([])
    setDraft('')
    setEditingNote(null)
    setSyncStatus('idle')
    setServerPosition(null)
    setAnnotationBusy(false)
    pending.current = pending.current?.key === activeKey ? pending.current : null
    async function open() {
      try {
        const requestedAt = Date.now()
        const access = payload<AccessResponse>(
          await api(`/library/${bookId}/access`, {
            method: 'POST',
            signal: abort.signal,
          }),
        )
        if (!active || identity.current !== activeKey) return
        const serverTime = Date.parse(access.serverTime ?? '')
        const midpoint = Math.round((requestedAt + Date.now()) / 2)
        serverClockOffset.current = Number.isFinite(serverTime) ? serverTime - midpoint : 0
        if (access.progress) cacheProgress(userId!, bookId!, access.progress)
        const format = access.format.toLowerCase()
        if (format !== 'epub' && format !== 'pdf')
          throw new Error('O formato deste arquivo não é compatível com o leitor.')
        const query = new URL(access.url, 'http://backend').search
        const response = await fetch(`/api/backend/library/${bookId}/file${query}`, {
          credentials: 'same-origin',
          cache: 'no-store',
          signal: abort.signal,
        })
        if (!response.ok) {
          const body = await response.json().catch(() => null) as { code?: string; message?: string } | null
          if (body?.code === 'BOOK_ACCESS_SUSPENDED' && body.message) throw new Error(body.message)
          throw new Error(
            response.status === 403
              ? 'O link expirou ou a licença está indisponível. Tente abrir o livro novamente.'
              : 'Não foi possível obter o arquivo do livro. Tente novamente.',
          )
        }
        const blob = await response.blob()
        if (!active || identity.current !== activeKey) return
        const currentPosition = lastPosition.current
        const initialPosition =
          restart && restartHandled.current !== activeKey
            ? undefined
            : (currentPosition?.position ?? access.progress?.position)
        setRemote({
          file: new File([blob], `livro-${bookId}.${format}`, {
            type: format === 'pdf' ? 'application/pdf' : 'application/epub+zip',
          }),
          initialPosition,
          publicationPages,
          ownerKey: activeKey,
        })
      } catch (error) {
        if (active && identity.current === activeKey)
          setLoadError(message(error, 'Não foi possível abrir este livro.'))
      } finally {
        if (active && identity.current === activeKey) setLoading(false)
      }
    }
    void open()
    return () => {
      active = false
      abort.abort()
    }
  }, [ready, bookId, userId, allowed, key, restart, openAttempt, cacheProgress, publicationPages])

  useEffect(() => {
    // Keep annotations through file retries, and clear them when the account or title changes.
    setAnnotations([])
    lastPosition.current = null
    lastCapturedAt.current = 0
    serverClockOffset.current = 0
    if (timer.current) clearTimeout(timer.current)
    pending.current = null
  }, [key])
  useEffect(() => {
    if (!restart) restartHandled.current = ''
  }, [restart])

  const loadAnnotations = useCallback(async () => {
    if (!bookId || userId == null || !allowed) return
    const activeKey = key
    setAnnotationsLoading(true)
    setAnnotationsError('')
    try {
      const items = await listAll<Annotation>(`/library/${bookId}/annotations`)
      if (identity.current === activeKey) setAnnotations(items)
    } catch (error) {
      if (identity.current === activeKey)
        setAnnotationsError(message(error, 'Não foi possível carregar suas marcações.'))
    } finally {
      if (identity.current === activeKey) setAnnotationsLoading(false)
    }
  }, [bookId, userId, allowed, key])
  useEffect(() => {
    if (ready) void loadAnnotations()
  }, [ready, loadAnnotations])
  useEffect(() => {
    const abort = new AbortController()
    setMatches([])
    setSearchError('')
    setSearchBusy(false)
    if (!query.trim() || !remote || !position) return
    const timeout = setTimeout(async () => {
      setSearchBusy(true)
      try {
        const results = (await controls.current?.search(query, abort.signal)) ?? []
        if (!abort.signal.aborted) setMatches(results)
      } catch (error) {
        if (!abort.signal.aborted)
          setSearchError(message(error, 'Não foi possível pesquisar no arquivo.'))
      } finally {
        if (!abort.signal.aborted) setSearchBusy(false)
      }
    }, 250)
    return () => {
      clearTimeout(timeout)
      abort.abort()
    }
  }, [query, remote, !!position])

  useEffect(() => {
    setFullscreenAvailable(!!document.fullscreenEnabled && !!shell.current?.requestFullscreen)
    const change = () => setFullscreen(document.fullscreenElement === shell.current)
    document.addEventListener('fullscreenchange', change)
    return () => document.removeEventListener('fullscreenchange', change)
  }, [ready, allowed])
  const close = useCallback(() => {
    setPanel(null)
    requestAnimationFrame(() => {
      opener.current?.focus({ preventScroll: true })
      if (document.activeElement !== opener.current)
        readingContent.current?.focus({ preventScroll: true })
    })
  }, [])

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (panel) close()
        else setFocus(false)
        return
      }
      if (
        panelRef.current?.contains(event.target as Node) ||
        event.defaultPrevented ||
        event.shiftKey ||
        !allowed ||
        !position ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement)?.tagName) ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        void run(() => controls.current?.next())
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        void run(() => controls.current?.prev())
      }
    }
    document.addEventListener('keydown', keydown)
    return () => document.removeEventListener('keydown', keydown)
  }, [panel, book, allowed, position, close])
  useEffect(() => {
    const element = panelRef.current
    if (!panel || !element) return
    element.scrollTop = 0
    element.querySelector<HTMLElement>('input,button,select')?.focus({ preventScroll: true })
  }, [panel])

  function toggle(next: Panel, button: HTMLElement) {
    opener.current = button
    setPanel((current) => (current === next ? null : next))
  }
  function settings(patch: Partial<ReaderPreferences>) {
    setState((s) => ({ ...s, reader: { ...s.reader, ...patch } }))
  }
  async function run(action: () => Promise<void> | undefined) {
    try {
      await action()
    } catch (error) {
      notify(message(error, 'Não foi possível mudar a posição. Tente novamente.'))
    }
  }
  function cancelSeek(pointer?: number) {
    if (pointer !== undefined && seekPointer.current !== pointer) return
    seekPointer.current = null
    seekRevision.current++
    setSeekPreview(null)
  }
  async function seek(percentage: number) {
    const revision = ++seekRevision.current
    setSeekPreview(percentage)
    await run(() => controls.current?.goToPercentage(percentage))
    if (seekRevision.current === revision) setSeekPreview(null)
  }
  function goTo(target: string) {
    void run(() => controls.current?.goTo(target))
    close()
  }
  async function toggleFullscreen() {
    const element = shell.current
    if (!element) return
    try {
      if (document.fullscreenElement === element) {
        await document.exitFullscreen()
      } else {
        // A mudança de área faria o EPUB recalcular as páginas ao entrar e sair.
        const bounds = readingContent.current?.getBoundingClientRect()
        element.style.setProperty(
          '--reader-fullscreen-width',
          bounds?.width ? `${bounds.width}px` : '',
        )
        element.style.setProperty(
          '--reader-fullscreen-height',
          bounds?.height ? `${bounds.height}px` : '',
        )
        await element.requestFullscreen()
      }
    } catch {
      notify('Não foi possível abrir a tela cheia. Você pode usar o modo foco.')
    }
  }
  async function removeAnnotation(item: Annotation) {
    const activeKey = key
    setAnnotationBusy(true)
    try {
      await api(`/library/${bookId}/annotations/${item.id}`, {
        method: 'DELETE',
      })
      if (identity.current !== activeKey) return
      setAnnotations((items) => items.filter((entry) => entry.id !== item.id))
      if (editingNote === item.id) {
        setEditingNote(null)
        setDraft('')
      }
      notify('Marcação removida.')
    } catch (error) {
      if (identity.current === activeKey)
        notify(message(error, 'Não foi possível remover. Tente novamente.'))
    } finally {
      if (identity.current === activeKey) setAnnotationBusy(false)
    }
  }
  async function bookmark() {
    if (!bookId || !position || annotationBusy) return
    const existing = annotations.find(
      (item) => item.type === 'bookmark' && item.startPosition === position.position,
    )
    if (existing) return removeAnnotation(existing)
    const activeKey = key
    setAnnotationBusy(true)
    try {
      const item = payload<Annotation>(
        await api(`/library/${bookId}/annotations`, {
          method: 'POST',
          json: {
            type: 'bookmark',
            startPosition: position.position,
            color: '#d6ac48',
          },
        }),
      )
      if (identity.current !== activeKey) return
      setAnnotations((items) => [item, ...items])
      notify('Posição marcada na sua conta.')
    } catch (error) {
      if (identity.current === activeKey)
        notify(message(error, 'Não foi possível marcar. Tente novamente.'))
    } finally {
      if (identity.current === activeKey) setAnnotationBusy(false)
    }
  }
  async function saveHighlight() {
    if (!bookId || !position || annotationBusy) return
    const note = draft.trim() || null
    const previousWrite = Date.parse(annotations.find((item) => item.id === editingNote)?.updatedAt ?? '')
    const capturedAt = editingNote ? captureWriteTime(Number.isFinite(previousWrite) ? previousWrite : 0) : undefined
    const activeKey = key
    const activeSession = getSessionGeneration()
    setAnnotationBusy(true)
    try {
      const excerpt = editingNote ? null : await controls.current?.excerpt()
      if (
        !mounted.current ||
        identity.current !== activeKey ||
        getSessionGeneration() !== activeSession
      )
        return
      if (!editingNote && !excerpt)
        throw new Error(
          'Selecione um trecho do texto antes de salvar um destaque.',
        )
      const body = editingNote
        ? { note, capturedAt }
        : {
            type: 'highlight',
            ...excerpt,
            color: '#d6ac48',
            note,
          }
      const item = payload<Annotation>(
        await api(`/library/${bookId}/annotations${editingNote ? `/${editingNote}` : ''}`, {
          method: editingNote ? 'PATCH' : 'POST',
          json: body,
        }),
      )
      if (identity.current !== activeKey) return
      setAnnotations((items) => [item, ...items.filter((entry) => entry.id !== item.id)])
      setDraft('')
      setEditingNote(null)
      if (capturedAt && Date.parse(item.updatedAt) > Date.parse(capturedAt)) {
        notify('A nota mais recente já está na sua conta.')
      } else {
        notify(editingNote ? 'Nota atualizada.' : 'Destaque salvo na sua conta.')
      }
    } catch (error) {
      if (identity.current === activeKey)
        notify(
          message(error, 'Não foi possível salvar. Seu texto foi mantido para tentar novamente.'),
        )
    } finally {
      if (identity.current === activeKey) setAnnotationBusy(false)
    }
  }

  if (book && !ready)
    return (
      <main className="page empty-state" id="main">
        <p role="status">Carregando sua biblioteca…</p>
      </main>
    )
  if (!allowed || (book && userId == null))
    return (
      <main className="page empty-state" id="main">
        <h1>Este livro ainda não está na sua biblioteca</h1>
        <Button asChild>
          <Link href={'/livros/' + book!.id}>Ver no catálogo</Link>
        </Button>
      </main>
    )
  return (
    <main
      id="main"
      ref={shell}
      className={'reader-shell restored-reader ' + (focus ? 'focus-mode' : '')}
      data-theme={preferences.theme}
      style={
        {
          '--reader-size': preferences.size + 'px',
          '--reader-selection': readerSelection[preferences.theme].background,
          '--reader-selection-ink': readerSelection[preferences.theme].foreground,
          '--reader-line': preferences.spacing,
          '--reader-font': preferences.font === 'serif' ? 'Georgia, serif' : 'Arial, sans-serif',
        } as CSSProperties
      }
    >
      <header className="reader-toolbar">
        <Button asChild variant="ghost" size="icon">
          <Link
            href={book ? '/biblioteca/' + book.id : '/biblioteca'}
            aria-label={book ? 'Voltar ao menu do livro' : 'Voltar à biblioteca'}
            title={book ? 'Voltar ao livro' : 'Voltar à biblioteca'}
          >
            <ArrowLeft size={21} />
          </Link>
        </Button>
        <div className="reader-book-label">
          <strong>{book?.title ?? 'Arquivo local'}</strong>
          <span>{book?.author ?? 'EPUB / PDF · leitura no dispositivo'}</span>
        </div>
        <div className="reader-tools" role="group" aria-label="Ferramentas de leitura">
          {book && (
            <div className="reader-library-tools">
              <Button
                variant="ghost"
                size="icon"
                className="reader-secondary"
                aria-label="Abrir sumário"
                aria-expanded={panel === 'contents'}
                aria-controls="reader-side-panel"
                title="Sumário"
                onClick={(e) => toggle('contents', e.currentTarget)}
              >
                <List size={21} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="reader-secondary"
                aria-label="Buscar no livro"
                aria-expanded={panel === 'search'}
                aria-controls="reader-side-panel"
                title="Buscar no livro"
                onClick={(e) => toggle('search', e.currentTarget)}
              >
                <Search size={21} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="reader-secondary"
                aria-label={isBookmarked ? 'Remover marcador' : 'Marcar página'}
                aria-pressed={isBookmarked}
                title={isBookmarked ? 'Remover marcador' : 'Marcar página'}
                disabled={!position || annotationBusy || annotationsLoading || !!annotationsError}
                onClick={() => void bookmark()}
              >
                <Bookmark size={21} fill={isBookmarked ? 'currentColor' : 'none'} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="reader-secondary"
                aria-label="Abrir notas e marcadores"
                aria-expanded={panel === 'notes'}
                aria-controls="reader-side-panel"
                title="Notas e marcadores"
                onClick={(e) => toggle('notes', e.currentTarget)}
              >
                <NotebookPen size={21} />
              </Button>
            </div>
          )}
          {book && <span className="reader-tools-divider reader-secondary" aria-hidden="true" />}
          <Button
            variant="ghost"
            size="icon"
            className="reader-secondary"
            aria-label="Alterar aparência"
            aria-expanded={panel === 'appearance'}
            aria-controls="reader-side-panel"
            title="Aparência da leitura"
            onClick={(e) => toggle('appearance', e.currentTarget)}
          >
            <span className="reader-aa">Aa</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="reader-focus-control"
            aria-label={focus ? 'Sair do modo foco' : 'Entrar no modo foco'}
            aria-pressed={focus}
            title={focus ? 'Sair do modo foco' : 'Modo foco'}
            onClick={() => {
              setFocus((f) => !f)
              setPanel(null)
            }}
          >
            <Focus size={20} />
          </Button>
          {fullscreenAvailable && (
            <Button
              variant="ghost"
              size="icon"
              className="reader-fullscreen-control"
              aria-label={fullscreen ? 'Sair da tela cheia' : 'Entrar em tela cheia'}
              aria-pressed={fullscreen}
              title={fullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
              onClick={() => void toggleFullscreen()}
            >
              {fullscreen ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
            </Button>
          )}
          {(book || fullscreenAvailable) && (
            <Button
              variant="ghost"
              size="icon"
              className="reader-more-control"
              aria-label="Mais ferramentas"
              aria-expanded={panel === 'tools'}
              aria-controls="reader-side-panel"
              onClick={(e) => toggle('tools', e.currentTarget)}
            >
              <Ellipsis size={21} />
            </Button>
          )}
        </div>
      </header>
      <div className="reader-body">
        {position && !panel && !engineError && (
          <>
            <button
              type="button"
              className="reader-page-edge is-previous"
              tabIndex={-1}
              aria-hidden="true"
              disabled={position.atStart}
              onClick={() => void run(() => controls.current?.prev())}
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              className="reader-page-edge is-next"
              tabIndex={-1}
              aria-hidden="true"
              disabled={position.atEnd}
              onClick={() => void run(() => controls.current?.next())}
            >
              <ChevronRight size={15} />
            </button>
          </>
        )}
        {panel && <div className="reader-panel-scrim" aria-hidden="true" onClick={close} />}
        {panel && (
          <aside
            id="reader-side-panel"
            className="reader-panel"
            ref={panelRef}
            aria-labelledby="reader-side-panel-title"
          >
            <div className="reader-panel-heading">
              <h2 id="reader-side-panel-title">{panelTitles[panel]}</h2>
              <Button variant="ghost" size="icon" aria-label="Fechar painel" onClick={close}>
                <X size={19} />
              </Button>
            </div>
            {panel === 'appearance' ? (
              <>
                <fieldset>
                  <legend>Tema de leitura</legend>
                  <div className="theme-choices">
                    {themes.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        data-swatch={t.id}
                        aria-pressed={preferences.theme === t.id}
                        onClick={() => settings({ theme: t.id })}
                      >
                        <b>Aa</b>
                        <span>{t.name}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>Fonte</legend>
                  <div className="reader-choice-row">
                    <Button
                      variant="outline"
                      aria-pressed={preferences.font === 'serif'}
                      onClick={() => settings({ font: 'serif' })}
                    >
                      Com serifa
                    </Button>
                    <Button
                      variant="outline"
                      aria-pressed={preferences.font === 'sans'}
                      onClick={() => settings({ font: 'sans' })}
                    >
                      Sem serifa
                    </Button>
                  </div>
                </fieldset>
                <label className="field reader-size-field">
                  <span>
                    Tamanho do texto <output>{preferences.size} px</output>
                  </span>
                  <input
                    type="range"
                    aria-label="Tamanho do texto"
                    aria-valuetext={`${preferences.size} pixels`}
                    min={readerTextSize.min}
                    max={readerTextSize.max}
                    step={1}
                    value={preferences.size}
                    onChange={(e) => settings({ size: Number(e.target.value) })}
                  />
                </label>
                <label className="field">
                  Espaçamento entre linhas
                  <select
                    value={preferences.spacing}
                    onChange={(e) => settings({ spacing: Number(e.target.value) })}
                  >
                    <option value="1.5">Compacto</option>
                    <option value="1.75">Confortável</option>
                    <option value="2">Amplo</option>
                  </select>
                </label>
                <label className="field">
                  Indicador de leitura
                  <select
                    value={preferences.progressDisplay}
                    onChange={(event) => settings({ progressDisplay: event.target.value === 'pages' ? 'pages' : 'percentage' })}
                  >
                    <option value="percentage">Porcentagem</option>
                    <option value="pages">Páginas</option>
                  </select>
                </label>
                <p className="reader-help">
                  O contador mostra o livro inteiro. No EPUB, a página é estimada. No PDF, é a página do arquivo.
                </p>
              </>
            ) : panel === 'tools' ? (
              <div className="reader-tool-list">
                {book && (
                  <>
                    <Button variant="ghost" onClick={() => setPanel('contents')}>
                      <List size={18} /> Abrir sumário
                    </Button>
                    <Button variant="ghost" onClick={() => setPanel('search')}>
                      <Search size={18} /> Buscar no livro
                    </Button>
                    <Button
                      variant="ghost"
                      aria-pressed={isBookmarked}
                      disabled={!position || annotationBusy || annotationsLoading || !!annotationsError}
                      onClick={() => void bookmark()}
                    >
                      <Bookmark size={18} fill={isBookmarked ? 'currentColor' : 'none'} />
                      {isBookmarked ? 'Remover marcador' : 'Marcar página'}
                    </Button>
                    <Button variant="ghost" onClick={() => setPanel('notes')}>
                      <NotebookPen size={18} /> Abrir notas e marcadores
                    </Button>
                  </>
                )}
                {fullscreenAvailable && (
                  <Button variant="ghost" onClick={() => {
                    close()
                    void toggleFullscreen()
                  }}>
                    {fullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                    {fullscreen ? 'Sair da tela cheia' : 'Entrar em tela cheia'}
                  </Button>
                )}
              </div>
            ) : panel === 'contents' ? (
              <nav aria-label="Capítulos">
                {!contents.length && (
                  <p className="reader-help">
                    {position
                      ? 'Este EPUB não fornece um sumário.'
                      : 'Abra o arquivo para consultar o sumário.'}
                  </p>
                )}
                {contents.map((entry, index) => (
                  <button
                    type="button"
                    className="chapter-link"
                    key={`${entry.position}:${index}`}
                    onClick={() => goTo(entry.position)}
                  >
                    {entry.label}
                  </button>
                ))}
              </nav>
            ) : panel === 'search' ? (
              <>
                <label className="field">
                  Pesquisar texto
                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Digite uma palavra"
                  />
                </label>
                <p className="reader-help" role="status">
                  {searchBusy
                    ? 'Pesquisando no arquivo…'
                    : query.trim()
                      ? `${matches.length} resultados encontrados`
                      : 'Encontre uma palavra ou trecho neste arquivo. PDFs de imagem não contêm texto pesquisável.'}
                </p>
                {searchError && (
                  <p className="error-message" role="alert">
                    {searchError}
                  </p>
                )}
                {matches.map((match, index) => (
                  <button
                    className="reader-search-result"
                    type="button"
                    key={`${match.position}:${index}`}
                    onClick={() => goTo(match.position)}
                  >
                    <strong>{match.label}</strong>
                    <span>{match.excerpt}</span>
                  </button>
                ))}
              </>
            ) : (
              <>
                {annotationsLoading && (
                  <p role="status" className="reader-help">
                    Carregando suas marcações…
                  </p>
                )}
                {annotationsError && (
                  <div role="alert">
                    <p className="error-message">{annotationsError}</p>
                    <Button
                      variant="outline"
                      disabled={annotationsLoading || annotationBusy}
                      onClick={() => void loadAnnotations()}
                    >
                      Tentar novamente
                    </Button>
                  </div>
                )}
                <h3>Marcadores</h3>
                {!annotations.some((item) => item.type === 'bookmark') && (
                  <p className="reader-help">
                    Use o ícone de marcador para guardar a posição atual na sua conta.
                  </p>
                )}
                {annotations
                  .filter((item) => item.type === 'bookmark')
                  .map((item) => (
                    <div className="reader-note" key={item.id}>
                      <Button
                        variant="ghost"
                        disabled={!position}
                        onClick={() => goTo(item.startPosition)}
                      >
                        {positionLabel(item.startPosition)}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={annotationBusy}
                        aria-label="Remover marcador"
                        onClick={() => void removeAnnotation(item)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  ))}
                <h3 className="reader-notes-heading">Destaques</h3>
                <label className="field">
                  {editingNote ? 'Editar nota' : 'Nota opcional'}
                  <textarea
                    value={draft}
                    maxLength={2000}
                    rows={4}
                    onChange={(event) => setDraft(event.target.value)}
                  />
                </label>
                <p className="reader-help">
                  Selecione o trecho que quer destacar. A nota é opcional.
                </p>
                <Button
                  className="w-full mt-3"
                  disabled={
                    !position ||
                    annotationBusy ||
                    annotationsLoading ||
                    !!annotationsError
                  }
                  onClick={() => void saveHighlight()}
                >
                  {annotationBusy ? 'Salvando…' : editingNote ? 'Salvar alteração' : 'Salvar destaque'}
                </Button>
                {editingNote && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setEditingNote(null)
                      setDraft('')
                    }}
                  >
                    Cancelar edição
                  </Button>
                )}
                {annotations
                  .filter((item) => item.type === 'highlight')
                  .map((item) => (
                    <div className="reader-note-entry" key={item.id}>
                      <Button
                        variant="ghost"
                        disabled={!position}
                        onClick={() => goTo(item.startPosition)}
                      >
                        {positionLabel(item.startPosition)}
                      </Button>
                      {item.highlightedText && (
                        <blockquote>
                          {item.highlightedText.slice(0, 180)}
                          {item.highlightedText.length > 180 ? '…' : ''}
                        </blockquote>
                      )}
                      {item.note && <p>{item.note}</p>}
                      <Button
                        variant="ghost"
                        disabled={annotationBusy}
                        onClick={() => {
                          setEditingNote(item.id)
                          setDraft(item.note ?? '')
                        }}
                      >
                        {item.note ? 'Editar nota' : 'Adicionar nota'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={annotationBusy}
                        aria-label="Remover destaque"
                        onClick={() => void removeAnnotation(item)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  ))}
              </>
            )}
          </aside>
        )}
        <section
          className="reader-document"
          aria-label="Conteúdo da leitura"
          ref={readingContent}
          tabIndex={-1}
        >
          {book ? (
            <>
              {loading && (
                <p className="p-6 text-center" role="status">
                  Obtendo o arquivo protegido…
                </p>
              )}
              {(loadError || engineError) && (
                <div className="p-6 text-center" role="alert">
                  <p className="error-message">{loadError || engineError}</p>
                  <Button
                    variant="outline"
                    disabled={loading}
                    onClick={() => setOpenAttempt((attempt) => attempt + 1)}
                  >
                    Tentar abrir novamente
                  </Button>
                </div>
              )}
              {remote?.ownerKey === key && (
                <LocalDocument
                  preferences={preferences}
                  fullscreen={fullscreen}
                  remote={remote}
                  highlights={highlights}
                  controlsRef={controls}
                  onPosition={moved}
                  onContents={setContents}
                  onError={setEngineError}
                />
              )}
            </>
          ) : (
            <LocalDocument
              preferences={preferences}
              fullscreen={fullscreen}
              controlsRef={controls}
              onPosition={moved}
              onError={setEngineError}
              onReset={() => {
                cancelSeek()
                setPosition(null)
                setEngineError('')
              }}
            />
          )}
        </section>
      </div>
      {book && (
        <>
          <div className="local-file-controls reader-sync-status" data-state={syncStatus} role="status" aria-live="polite">
            <span>
              {syncStatus === 'saving'
                ? 'Salvando progresso…'
                : syncStatus === 'pending'
                  ? 'Progresso aguardando envio…'
                  : syncStatus === 'saved'
                    ? 'Progresso salvo na sua conta.'
                    : syncStatus === 'error'
                      ? 'Não foi possível salvar seu progresso.'
                      : syncStatus === 'conflict'
                        ? 'Há uma posição mais recente na sua conta.'
                        : 'O progresso será salvo conforme você lê.'}
            </span>
            {syncStatus === 'error' && (
              <Button variant="outline" size="sm" onClick={() => void flush()}>
                Tentar salvar novamente
              </Button>
            )}
            {syncStatus === 'conflict' && serverPosition && (
              <Button variant="outline" size="sm" onClick={() => goTo(serverPosition)}>
                Restaurar posição salva
              </Button>
            )}
          </div>
        </>
      )}
      {(book || position) && (
          <footer className="reader-footer">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Página anterior"
              disabled={!position || position.atStart || !!engineError}
              onClick={() => void run(() => controls.current?.prev())}
            >
              <ChevronLeft size={25} />
            </Button>
            <label className="reader-position">
              <span>{position?.label ?? 'Preparando leitura…'}</span>
              <input
                aria-label="Posição no livro"
                type="range"
                min="0"
                max="100"
                step="0.1"
                value={visiblePercentage}
                disabled={!position || !!engineError}
                onPointerDown={(event) => {
                  if (!event.isPrimary || event.button !== 0) return
                  seekPointer.current = event.pointerId
                  seekRevision.current++
                  event.currentTarget.setPointerCapture(event.pointerId)
                }}
                onPointerUp={(event) => {
                  if (seekPointer.current !== event.pointerId) return
                  seekPointer.current = null
                  void seek(event.currentTarget.valueAsNumber)
                  if (event.currentTarget === document.activeElement)
                    readingContent.current?.focus({ preventScroll: true })
                }}
                onPointerCancel={(event) => cancelSeek(event.pointerId)}
                onLostPointerCapture={(event) => cancelSeek(event.pointerId)}
                onChange={(event) => {
                  const value = event.currentTarget.valueAsNumber
                  if (seekPointer.current !== null) setSeekPreview(value)
                  else void seek(value)
                }}
              />
            </label>
            <span
              className="reader-percentage"
              aria-live="off"
              title={preferences.progressDisplay === 'pages' && position?.estimatedPages
                ? 'Estimativa de páginas do livro inteiro'
                : undefined}
            >
              {preferences.progressDisplay === 'pages' && position
                ? `${visiblePage}/${position.totalPages}`
                : `${Math.round(visiblePercentage)}%`}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Próxima página"
              disabled={!position || position.atEnd || !!engineError}
              onClick={() => void run(() => controls.current?.next())}
            >
              <ChevronRight size={25} />
            </Button>
          </footer>
      )}
    </main>
  )
}
