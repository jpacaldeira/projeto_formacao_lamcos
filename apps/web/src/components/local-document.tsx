'use client'
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react'
import type { ReaderPreferences } from '@/lib/demo-state'
import { Button } from './ui/button'
import { ChevronLeft, ChevronRight, FileUp } from 'lucide-react'

type Local = { file: File; kind: 'epub' | 'pdf' }
export type RemoteDocument = { file: File; initialPosition?: string }
export type DocumentEntry = {
  position: string
  label: string
  excerpt?: string
}
export type DocumentPosition = {
  position: string
  percentage: number
  page: number
  label: string
  atStart: boolean
  atEnd: boolean
  restored?: boolean
}
export type DocumentExcerpt = {
  startPosition: string
  endPosition: string
  highlightedText: string
}
export type DocumentControls = {
  prev(): Promise<void>
  next(): Promise<void>
  goTo(position: string): Promise<void>
  goToPercentage(percentage: number): Promise<void>
  search(query: string, signal?: AbortSignal): Promise<DocumentEntry[]>
  excerpt(): Promise<DocumentExcerpt | null>
}
type Props = {
  preferences: ReaderPreferences
  remote?: RemoteDocument
  controlsRef?: Ref<DocumentControls>
  onPosition?(position: DocumentPosition): void
  onContents?(contents: DocumentEntry[]): void
  onError?(message: string): void
}
type EpubLocation = import('epubjs/types/rendition').Location

export function LocalDocument({
  preferences,
  remote,
  controlsRef,
  onPosition,
  onContents,
  onError,
}: Props) {
  const [localDoc, setLocalDoc] = useState<Local | null>(null)
  const doc = useMemo<Local | null>(
    () =>
      remote
        ? {
            file: remote.file,
            kind: remote.file.name.toLowerCase().endsWith('.epub') ? 'epub' : 'pdf',
          }
        : localDoc,
    [remote, localDoc],
  )
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(1)
  const [label, setLabel] = useState('')
  const [epubReady, setEpubReady] = useState(false)
  const [width, setWidth] = useState(0)
  const area = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const epub = useRef<import('epubjs').Book | null>(null)
  const rendition = useRef<import('epubjs').Rendition | null>(null)
  const pdf = useRef<import('pdfjs-dist').PDFDocumentProxy | null>(null)
  const currentPage = useRef(1)
  const initialPdf = useRef(true)
  const selectedCfi = useRef<string | null>(null)
  const callbacks = useRef({ onPosition, onContents, onError })
  callbacks.current = { onPosition, onContents, onError }
  currentPage.current = page

  async function navigate(position: string) {
    selectedCfi.current = null
    if (pdf.current) {
      const match = /^page:(\d+)$/.exec(position)
      if (!match) throw new Error('Este marcador não pertence a uma página PDF.')
      setPage(Math.max(1, Math.min(pdf.current.numPages, Number(match[1]))))
    } else if (rendition.current) await rendition.current.display(position)
  }
  useImperativeHandle(
    controlsRef,
    () => ({
      async prev() {
        selectedCfi.current = null
        if (pdf.current) setPage((p) => Math.max(1, p - 1))
        else await rendition.current?.prev()
      },
      async next() {
        selectedCfi.current = null
        if (pdf.current) setPage((p) => Math.min(pdf.current!.numPages, p + 1))
        else await rendition.current?.next()
      },
      goTo: navigate,
      async goToPercentage(percentage) {
        if (pdf.current) setPage(1 + Math.round(((pdf.current.numPages - 1) * percentage) / 100))
        else if (epub.current && rendition.current) {
          const target = epub.current.locations.cfiFromPercentage(percentage / 100)
          if (target) await navigate(target)
        }
      },
      async search(query, signal) {
        const term = query.trim()
        if (!term) return []
        const results: DocumentEntry[] = []
        const openedPdf = pdf.current
        const openedEpub = epub.current
        if (openedPdf) {
          for (let n = 1; n <= openedPdf.numPages; n++) {
            if (signal?.aborted || openedPdf !== pdf.current) break
            const content = await (await openedPdf.getPage(n)).getTextContent()
            const text = content.items.map((item) => ('str' in item ? item.str : '')).join(' ')
            const index = text.toLocaleLowerCase().indexOf(term.toLocaleLowerCase())
            if (index >= 0)
              results.push({
                position: `page:${n}`,
                label: `Página ${n}`,
                excerpt: text.slice(Math.max(0, index - 40), index + term.length + 100),
              })
          }
        } else if (openedEpub) {
          const sections: import('epubjs/types/section').default[] = []
          openedEpub.spine.each((section: import('epubjs/types/section').default) =>
            sections.push(section),
          )
          for (const section of sections) {
            if (signal?.aborted || openedEpub !== epub.current) break
            await section.load(openedEpub.load.bind(openedEpub))
            // epub.js' runtime returns CFI/excerpt pairs; its shipped declaration says Element[].
            const matches = section.find(term) as unknown as {
              cfi: string
              excerpt: string
            }[]
            results.push(
              ...matches.map((match) => ({
                position: match.cfi,
                label: `Seção ${section.index + 1}`,
                excerpt: match.excerpt,
              })),
            )
          }
        }
        return results
      },
      async excerpt() {
        if (pdf.current) {
          const n = currentPage.current
          const content = await (await pdf.current.getPage(n)).getTextContent()
          const text = content.items
            .map((item) => ('str' in item ? item.str : ''))
            .join(' ')
            .trim()
            .slice(0, 10000)
          return text
            ? {
                startPosition: `page:${n}`,
                endPosition: `page:${n}`,
                highlightedText: text,
              }
            : null
        }
        const view = rendition.current
        const book = epub.current
        if (!view || !book) return null
        if (selectedCfi.current) {
          const cfi = selectedCfi.current
          const text = (await book.getRange(cfi)).toString().trim().slice(0, 10000)
          return text ? { startPosition: cfi, endPosition: cfi, highlightedText: text } : null
        }
        const location = view.location
        if (!location?.start?.cfi || !location.end?.cfi) return null
        const start = await book.getRange(location.start.cfi)
        const end = await book.getRange(location.end.cfi)
        if (start.startContainer.ownerDocument !== end.endContainer.ownerDocument) return null
        const range = start.cloneRange()
        range.setEnd(end.endContainer, end.endOffset)
        const text = range.toString().trim().slice(0, 10000)
        return text
          ? {
              startPosition: location.start.cfi,
              endPosition: location.end.cfi,
              highlightedText: text,
            }
          : null
      },
    }),
    [],
  )

  useEffect(() => {
    if (!area.current) return
    const observer = new ResizeObserver((entries) =>
      setWidth(Math.round(entries[0]?.contentRect.width ?? 0)),
    )
    observer.observe(area.current)
    return () => observer.disconnect()
  }, [doc])
  useEffect(() => {
    if (!doc) return
    let active = true
    let restored = false
    let displayComplete = false
    let localBook: import('epubjs').Book | null = null
    let task: import('pdfjs-dist').PDFDocumentLoadingTask | null = null
    setError('')
    setLoading(true)
    setPage(1)
    setTotal(1)
    setEpubReady(false)
    setLabel('')
    selectedCfi.current = null
    initialPdf.current = true
    callbacks.current.onContents?.([])
    function failed(message: string) {
      if (!active) return
      setError(message)
      setLoading(false)
      callbacks.current.onError?.(message)
    }
    async function open() {
      try {
        const bytes = await doc!.file.arrayBuffer()
        if (!active) return
        if (doc!.kind === 'epub') {
          const { default: ePub } = await import('epubjs')
          if (!active) return
          localBook = ePub()
          epub.current = localBook
          await localBook.open(bytes)
          await localBook.ready
          if (!active) return
          // Percentage must come from the actual EPUB locations, never a pseudo page count.
          await localBook.locations.generate(1600)
          if (!active) return
          const navigation = await localBook.loaded.navigation
          const contents: DocumentEntry[] = []
          function collect(items: typeof navigation.toc, depth = 0) {
            for (const item of items) {
              contents.push({
                position: item.href,
                label: `${'  '.repeat(depth)}${item.label.trim()}`,
              })
              if (item.subitems) collect(item.subitems, depth + 1)
            }
          }
          collect(navigation.toc)
          callbacks.current.onContents?.(contents)
          const view = localBook.renderTo(area.current!, {
            width: '100%',
            height: '100%',
            spread: preferences.columns === 1 ? 'none' : 'auto',
            allowScriptedContent: false,
          })
          rendition.current = view
          view.on('displayError', () =>
            failed('Não foi possível exibir este EPUB. Tente abri-lo novamente.'),
          )
          const report = (location: EpubLocation, initial = false) => {
            if (!active || !localBook || !location?.start?.cfi || (!restored && !initial)) return
            const section = location.start.displayed
            const text = section
              ? `Seção: página ${section.page} de ${section.total}`
              : 'Arquivo EPUB'
            setLabel(text)
            const fraction = localBook.locations.percentageFromCfi(location.start.cfi)
            callbacks.current.onPosition?.({
              position: location.start.cfi,
              percentage: location.atEnd
                ? 100
                : location.atStart
                  ? 0
                  : Math.round(Math.max(0, Math.min(1, fraction || 0)) * 10000) / 100,
              page: section?.page ?? 1,
              label: text,
              atStart: location.atStart,
              atEnd: location.atEnd,
              restored: initial,
            })
          }
          view.on('relocated', (location: EpubLocation) => {
            selectedCfi.current = null
            if (!displayComplete) return
            const initial = !restored
            restored = true
            report(location, initial)
          })
          view.on('selected', (cfi: string) => {
            selectedCfi.current = cfi
          })
          view.on('keydown', (event: KeyboardEvent) => {
            if (
              event.altKey ||
              event.ctrlKey ||
              event.metaKey ||
              ['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement)?.tagName)
            )
              return
            if (event.key === 'ArrowRight') {
              event.preventDefault()
              void view.next().catch(() => failed('Não foi possível avançar a leitura.'))
            }
            if (event.key === 'ArrowLeft') {
              event.preventDefault()
              void view.prev().catch(() => failed('Não foi possível voltar a leitura.'))
            }
          })
          await view.display(remote?.initialPosition)
          if (!active) return
          displayComplete = true
          setEpubReady(true)
          if (view.location?.start?.cfi) {
            restored = true
            report(view.location, true)
          } else await view.reportLocation()
        } else {
          const pdfjs = await import('pdfjs-dist')
          if (!active) return
          pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
          task = pdfjs.getDocument({ data: bytes })
          const localPdf = await task.promise
          if (!active) {
            await task.destroy()
            return
          }
          pdf.current = localPdf
          setTotal(localPdf.numPages)
          const initial = /^page:(\d+)$/.exec(remote?.initialPosition ?? '')
          setPage(initial ? Math.max(1, Math.min(localPdf.numPages, Number(initial[1]))) : 1)
          // PDFs without outlines still have a real navigable page index.
          callbacks.current.onContents?.(
            Array.from({ length: localPdf.numPages }, (_, n) => ({
              position: `page:${n + 1}`,
              label: `Página ${n + 1}`,
            })),
          )
        }
      } catch {
        failed(
          'Não foi possível abrir o arquivo. Confira se é um EPUB ou PDF válido e sem proteção DRM.',
        )
      } finally {
        if (active) setLoading(false)
      }
    }
    void open()
    return () => {
      active = false
      rendition.current = null
      epub.current = null
      pdf.current = null
      try {
        localBook?.destroy()
      } catch {}
      if (task) void task.destroy()
    }
  }, [doc])

  useEffect(() => {
    if (!epubReady || !rendition.current) return
    const themes = rendition.current.themes
    const colors = {
      paper: ['#f2e8d1', '#24334b'],
      blue: ['#1b1b28', '#ede6d5'],
      white: ['#ffffff', '#202020'],
      black: ['#111111', '#e8e8e8'],
    }[preferences.theme]
    themes.register('orelha', {
      body: {
        background: colors[0] + ' !important',
        color: colors[1] + ' !important',
        'font-family': preferences.font === 'serif' ? 'Georgia, serif' : 'Arial, sans-serif',
        'line-height': String(preferences.spacing),
      },
    })
    themes.select('orelha')
    themes.fontSize(preferences.size + 'px')
  }, [preferences, epubReady])
  useEffect(() => {
    if (epubReady && rendition.current)
      rendition.current.spread(preferences.columns === 1 ? 'none' : 'auto')
  }, [preferences.columns, epubReady])
  useEffect(() => {
    if (!doc || doc.kind !== 'pdf' || !pdf.current || loading) return
    let active = true
    let render: import('pdfjs-dist').RenderTask | undefined
    async function draw() {
      try {
        const p = await pdf.current!.getPage(page)
        if (!active || !canvas.current || !area.current) return
        const natural = p.getViewport({ scale: 1 })
        const scale = Math.max(0.1, Math.min(2, (area.current.clientWidth - 32) / natural.width))
        const viewport = p.getViewport({ scale })
        const element = canvas.current
        element.width = viewport.width * devicePixelRatio
        element.height = viewport.height * devicePixelRatio
        element.style.width = viewport.width + 'px'
        element.style.height = viewport.height + 'px'
        render = p.render({
          canvas: element,
          viewport,
          transform: [devicePixelRatio, 0, 0, devicePixelRatio, 0, 0],
        })
        await render.promise
        if (!active) return
        const text = `Página ${page} de ${total}`
        setLabel(text)
        callbacks.current.onPosition?.({
          position: `page:${page}`,
          percentage: total > 1 ? Math.round(((page - 1) / (total - 1)) * 10000) / 100 : 100,
          page,
          label: text,
          atStart: page === 1,
          atEnd: page === total,
          restored: initialPdf.current,
        })
        initialPdf.current = false
      } catch (err) {
        if (active && !(err instanceof Error && err.name === 'RenderingCancelledException')) {
          const message = 'Não foi possível renderizar esta página.'
          setError(message)
          callbacks.current.onError?.(message)
        }
      }
    }
    void draw()
    return () => {
      active = false
      render?.cancel()
    }
  }, [doc, page, total, loading, width])

  return (
    <div className="local-document">
      {!remote && (
        <div className="local-file-bar">
          <label className="upload-label">
            <FileUp size={18} />
            {doc ? 'Trocar arquivo' : 'Abrir EPUB ou PDF'}
            <input
              type="file"
              accept=".epub,.pdf,application/epub+zip,application/pdf"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (!file) return
                if (file.size > 25 * 1024 * 1024) {
                  setError('Escolha um arquivo de até 25 MB.')
                  return
                }
                const kind = file.name.toLowerCase().endsWith('.epub')
                  ? 'epub'
                  : file.name.toLowerCase().endsWith('.pdf')
                    ? 'pdf'
                    : null
                if (!kind) {
                  setError('Escolha um arquivo EPUB ou PDF.')
                  return
                }
                setLocalDoc({ file, kind })
              }}
            />
          </label>
          <span>{doc?.file.name ?? 'O arquivo permanece no seu dispositivo.'}</span>
        </div>
      )}
      {error && !remote && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      {!doc ? (
        <div className="local-empty">
          <FileUp size={40} />
          <h1>Leia um arquivo seu</h1>
          <p>
            Abra um EPUB ou PDF de até 25 MB. O arquivo não é enviado a nenhum servidor e precisa
            ser selecionado novamente ao sair.
          </p>
        </div>
      ) : (
        <>
          {loading && (
            <p role="status" className="p-6">
              Abrindo arquivo…
            </p>
          )}
          <div className={'local-render-area ' + (doc.kind === 'pdf' ? 'is-pdf' : '')} ref={area}>
            {doc.kind === 'pdf' && (
              <canvas ref={canvas} aria-label={'Página ' + page + ' do PDF'} />
            )}
          </div>
          {!remote && (
            <div className="local-file-controls">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Página anterior do arquivo"
                disabled={loading || !!error || (doc.kind === 'pdf' && page === 1)}
                onClick={() =>
                  doc.kind === 'epub'
                    ? void rendition.current
                        ?.prev()
                        .catch(() => setError('Não foi possível voltar a leitura.'))
                    : setPage((p) => Math.max(1, p - 1))
                }
              >
                <ChevronLeft />
              </Button>
              <span>{doc.kind === 'pdf' ? `Página ${page} de ${total}` : label}</span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Próxima página do arquivo"
                disabled={loading || !!error || (doc.kind === 'pdf' && page === total)}
                onClick={() =>
                  doc.kind === 'epub'
                    ? void rendition.current
                        ?.next()
                        .catch(() => setError('Não foi possível avançar a leitura.'))
                    : setPage((p) => Math.min(total, p + 1))
                }
              >
                <ChevronRight />
              </Button>
            </div>
          )}
          {doc.kind === 'pdf' && (
            <p className="local-pdf-note">
              O PDF mantém as cores e a tipografia originais. O tema altera a moldura do leitor.
            </p>
          )}
        </>
      )}
    </div>
  )
}
