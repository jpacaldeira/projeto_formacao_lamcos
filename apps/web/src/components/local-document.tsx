'use client'
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react'
import { readerSelection, type ReaderPreferences } from '@/lib/demo-state'
import {
  epubHighlightRange, pdfExcerpt, pdfHighlightRange, pdfPosition,
  type DocumentExcerpt, type DocumentHighlight,
} from '@/lib/document-highlights'
import { FileUp } from 'lucide-react'

type Local = { file: File; kind: 'epub' | 'pdf' }
export type RemoteDocument = { file: File; initialPosition?: string; publicationPages?: number }
export type DocumentEntry = {
  position: string
  label: string
  excerpt?: string
}
export type DocumentPosition = {
  position: string
  percentage: number
  page: number
  totalPages: number
  estimatedPages?: boolean
  label: string
  atStart: boolean
  atEnd: boolean
  restored?: boolean
  repaginated?: boolean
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
  fullscreen?: boolean
  remote?: RemoteDocument
  controlsRef?: Ref<DocumentControls>
  highlights?: readonly DocumentHighlight[]
  onPosition?(position: DocumentPosition): void
  onContents?(contents: DocumentEntry[]): void
  onError?(message: string): void
  onReset?(): void
}
type EpubLocation = import('epubjs/types/rendition').Location
type PdfMark = { key: string; left: number; top: number; width: number; height: number; color: string }
const noHighlights: readonly DocumentHighlight[] = []

type ReadingViewport = { width: number; height: number; columns: 1 | 2 }
type EpubLayout = Pick<ReaderPreferences, 'size' | 'font' | 'spacing'> & ReadingViewport
const minSpreadWidth = 600

export function pageAtPercentage(total: number, percentage: number) {
  return 1 + Math.round(((total - 1) * percentage) / 100)
}

function measureReadingViewport(surface: HTMLElement, previous?: EpubLayout | null): ReadingViewport {
  const reader = surface.closest('.reader-shell')
  const width = surface.clientWidth
  const height = surface.clientHeight
  // Fullscreen keeps the spread while it can hold the original page dimensions.
  if (reader && document.fullscreenElement === reader && previous?.width === width && previous.height === height)
    return { width, height, columns: previous.columns }

  const horizontal = (reader?.clientWidth ?? window.innerWidth) > (reader?.clientHeight ?? window.innerHeight)
  return { width, height, columns: horizontal && width >= minSpreadWidth ? 2 : 1 }
}

function epubColors(view: import('epubjs').Rendition, theme: ReaderPreferences['theme']) {
  const [background, foreground] = {
    paper: ['#f2e8d1', '#24334b'],
    blue: ['#1b1b28', '#ede6d5'],
    white: ['#ffffff', '#202020'],
    black: ['#111111', '#e8e8e8'],
  }[theme]
  view.themes.override('background-color', background, true)
  view.themes.override('color', foreground, true)
  view.themes.override('--orelha-selection', readerSelection[theme].background)
  view.themes.override('--orelha-selection-ink', readerSelection[theme].foreground)
}

function epubTypography(view: import('epubjs').Rendition, layout: EpubLayout) {
  view.themes.override('--orelha-font-size', layout.size + 'px')
  view.themes.override('--orelha-font-family', layout.font === 'serif' ? 'Georgia, serif' : 'Arial, sans-serif')
  view.themes.override('--orelha-line-height', String(layout.spacing))
}

export function LocalDocument({
  preferences,
  fullscreen = false,
  remote,
  controlsRef,
  highlights = noHighlights,
  onPosition,
  onContents,
  onError,
  onReset,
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

  const [epubReady, setEpubReady] = useState(false)
  const [{ width, height, columns }, setViewport] = useState<ReadingViewport>({ width: 0, height: 0, columns: 1 })
  const epubQueue = useRef(Promise.resolve())
  const latestEpubSeek = useRef(0)
  const linearSections = useRef<import('epubjs/types/section').default[]>([])
  const appliedLayout = useRef<EpubLayout | null>(null)
  const pendingLayout = useRef<{ displayed: boolean } | null>(null)
  const epubNeedsDisplay = useRef(false)
  const epubPosition = useRef<{ anchor: string; firstVisible: string; percentage: number } | null>(null)
  const latestPreferences = useRef(preferences)
  latestPreferences.current = preferences
  const area = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const pdfText = useRef<HTMLDivElement>(null)
  const [renderedText, setRenderedText] = useState<{ page: number } | null>(null)
  const [pdfMarks, setPdfMarks] = useState<PdfMark[]>([])
  const selectedPdf = useRef<DocumentExcerpt | null>(null)
  const epubHighlights = useRef(new Map<string, string>())
  const epub = useRef<import('epubjs').Book | null>(null)
  const rendition = useRef<import('epubjs').Rendition | null>(null)
  const pdf = useRef<import('pdfjs-dist').PDFDocumentProxy | null>(null)
  const currentPage = useRef(1)
  const initialPdf = useRef(true)
  const displayedPdfPage = useRef<number | null>(null)
  const pdfWasFullscreen = useRef(false)
  const normalPdfScroll = useRef<{ page: number; fraction: number } | null>(null)
  const selectedCfi = useRef<string | null>(null)
  const callbacks = useRef({ onPosition, onContents, onError })
  callbacks.current = { onPosition, onContents, onError }
  currentPage.current = page

  const queueEpub = useCallback((action: (view: import('epubjs').Rendition) => Promise<void>) => {
    const view = rendition.current
    const job = epubQueue.current.then(async () => {
      if (!view || view !== rendition.current) return
      await action(view)
      // epub.js reports the location on the next animation frame after navigation.
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    })
    epubQueue.current = job.catch(() => {})
    return job
  }, [])

  async function navigate(position: string) {
    selectedCfi.current = null
    selectedPdf.current = null
    if (pdf.current) {
      const target = pdfPosition(position)
      if (!target) throw new Error('Este marcador não pertence a uma página PDF.')
      setPage(Math.min(pdf.current.numPages, target.page))
    } else await queueEpub((view) => view.display(position))
  }
  useImperativeHandle(
    controlsRef,
    () => ({
      async prev() {
        selectedCfi.current = null
        selectedPdf.current = null
        if (pdf.current) setPage((p) => Math.max(1, p - 1))
        else await queueEpub((view) => view.prev())
      },
      async next() {
        selectedCfi.current = null
        selectedPdf.current = null
        if (pdf.current) setPage((p) => Math.min(pdf.current!.numPages, p + 1))
        else await queueEpub((view) => view.next())
      },
      goTo: navigate,
      async goToPercentage(percentage) {
        selectedPdf.current = null
        if (pdf.current) {
          setPage(pageAtPercentage(pdf.current.numPages, percentage))
          return
        }
        const book = epub.current
        if (!book) return
        selectedCfi.current = null
        const revision = ++latestEpubSeek.current
        await queueEpub(async (view) => {
          if (revision !== latestEpubSeek.current) return
          if (percentage === 0) {
            await view.display()
            return
          }
          const sections = linearSections.current
          const target = book.locations.length()
            ? book.locations.cfiFromPercentage(percentage / 100)
            : sections[pageAtPercentage(sections.length, percentage) - 1]?.href
          if (typeof target === 'string' && target) await view.display(target)
        })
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
          return selectedPdf.current && pdfPosition(selectedPdf.current.startPosition)?.page === n
            ? selectedPdf.current
            : null
        }
        const book = epub.current
        const cfi = selectedCfi.current
        if (!book || !cfi) return null
        const range = await book.getRange(cfi)
        if (epub.current !== book || selectedCfi.current !== cfi || range.collapsed) return null
        const text = range.toString().trim().slice(0, 10000)
        return text ? { startPosition: cfi, endPosition: cfi, highlightedText: text } : null
      },
    }),
    [],
  )

  useEffect(() => {
    const surface = area.current
    if (!surface) return
    const observer = new ResizeObserver(() => {
      const next = measureReadingViewport(surface, appliedLayout.current)
      setViewport((previous) =>
        previous.width === next.width && previous.height === next.height && previous.columns === next.columns
          ? previous
          : next,
      )
    })
    observer.observe(surface)
    const reader = surface.closest('.reader-shell')
    if (reader) observer.observe(reader)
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
    epubQueue.current = Promise.resolve()
    linearSections.current = []
    pendingLayout.current = null
    epubNeedsDisplay.current = false
    epubPosition.current = null
    appliedLayout.current = null

    selectedCfi.current = null
    selectedPdf.current = null
    epubHighlights.current.clear()
    setRenderedText(null)
    displayedPdfPage.current = null
    pdfWasFullscreen.current = false
    normalPdfScroll.current = null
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
          const locations = await localBook.locations.generate(1600)
          if (!active) return
          const sections: typeof linearSections.current = []
          localBook.spine.each((section: (typeof sections)[number]) => {
            if (section.linear) sections.push(section)
          })
          linearSections.current = sections
          const declaredPages = remote?.publicationPages ?? 0
          const totalPages = Number.isSafeInteger(declaredPages) && declaredPages > 0
            ? declaredPages
            : Math.max(1, locations.length, sections.length)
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
          const surface = area.current!
          const initial = latestPreferences.current
          const layout = { ...initial, ...measureReadingViewport(surface) }
          // Numeric dimensions give the observed reading area control over pagination.
          const view = localBook.renderTo(surface, {
            width: layout.width,
            height: layout.height,
            flow: 'paginated',
            minSpreadWidth,
            resizeOnOrientationChange: false,
            allowScriptedContent: false,
          })
          rendition.current = view
          view.themes.register('default', {
            '::selection': {
              'background-color': 'var(--orelha-selection) !important',
              'color': 'var(--orelha-selection-ink) !important',
            },
            'body, p, li, blockquote, dd, dt': {
              'font-size': 'var(--orelha-font-size) !important',
              'font-family': 'var(--orelha-font-family) !important',
              'line-height': 'var(--orelha-line-height) !important',
            },
          })
          epubColors(view, initial.theme)
          epubTypography(view, layout)
          appliedLayout.current = layout
          view.on('displayError', () => {
            if (!active) return
            pendingLayout.current = null
            failed('Não foi possível exibir este EPUB. Tente abri-lo novamente.')
          })
          view.on('displayed', () => {
            if (active && pendingLayout.current) pendingLayout.current.displayed = true
          })
          const report = (location: EpubLocation, initial = false, repaginated = false) => {
            if (!active || !localBook || !location?.start?.cfi || (!restored && !initial)) return
            const section = location.start.displayed
            const text = section
              ? `Seção: página ${section.page} de ${section.total}`
              : 'Arquivo EPUB'

            const last = epubPosition.current
            const firstVisible = location.start.cfi
            const resume = initial && remote?.initialPosition?.startsWith('epubcfi(')
              ? remote.initialPosition
              : undefined
            const anchor = resume ?? (repaginated && last ? last.anchor : firstVisible)
            const fraction = locations.length
              ? localBook.locations.percentageFromCfi(anchor)
              : Math.max(0, sections.findIndex((section) => section.index === location.start.index))
                / Math.max(1, sections.length - 1)
            const percentage = repaginated && last ? last.percentage :
              location.atEnd ? 100 : location.atStart ? 0 :
                Math.round(Math.max(0, Math.min(1, fraction || 0)) * 10000) / 100
            epubPosition.current = { anchor, firstVisible, percentage }
            callbacks.current.onPosition?.({
              position: anchor,
              percentage,
              page: pageAtPercentage(totalPages, percentage),
              totalPages,
              estimatedPages: true,
              label: text,
              atStart: location.atStart,
              atEnd: location.atEnd,
              restored: initial,
              repaginated,
            })
          }
          view.on('relocated', (location: EpubLocation) => {
            if (selectedCfi.current && localBook?.spine.get(selectedCfi.current)?.index !== location?.start?.index)
              selectedCfi.current = null
            if (!active || !displayComplete || !location?.start?.cfi || !area.current?.clientWidth) return
            const layout = pendingLayout.current
            if (layout && !layout.displayed) return
            if (layout) {
              pendingLayout.current = null
            }
            const initial = !restored
            restored = true
            const last = epubPosition.current
            const unchanged = last?.firstVisible === location.start.cfi && last.anchor !== last.firstVisible
            report(location, initial, !!layout || unchanged)
          })
          const selectionDocuments = new WeakSet<Document>()
          view.hooks.content.register((contents: import('epubjs/types/contents').default) => {
            const document = contents.document
            if (!active || !document) return
            // Themes runs before this hook. Measure the styled document before locating the CFI.
            contents.emit('expand')
            if (selectionDocuments.has(document)) return
            selectionDocuments.add(document)
            document.addEventListener('selectionchange', () => {
              if (!active) return
              const selection = contents.window.getSelection()
              if (selection?.rangeCount && !selection.isCollapsed) {
                selectedCfi.current = selection.toString().trim()
                  ? contents.cfiFromRange(selection.getRangeAt(0))
                  : null
              } else if (document.hasFocus()) {
                selectedCfi.current = null
              }
            })
            document.addEventListener('pointerdown', () => {
              if (active) selectedCfi.current = null
            })
          })
          view.on('keydown', (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
              selectedCfi.current = null
              ;(event.target as Node | null)?.ownerDocument?.getSelection()?.removeAllRanges()
            }
            if (
              event.defaultPrevented ||
              event.shiftKey ||
              event.altKey ||
              event.ctrlKey ||
              event.metaKey ||
              ['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement)?.tagName)
            )
              return
            if (event.key === 'ArrowRight') {
              selectedCfi.current = null
              event.preventDefault()
              void queueEpub((view) => view.next()).catch(() => failed('Não foi possível avançar a leitura.'))
            }
            if (event.key === 'ArrowLeft') {
              selectedCfi.current = null
              event.preventDefault()
              void queueEpub((view) => view.prev()).catch(() => failed('Não foi possível voltar a leitura.'))
            }
          })
          await view.started
          if (!active) return
          // The EPUB may set its own spread during startup. Apply the reader layout before displaying.
          view.spread(layout.columns === 1 ? 'none' : 'auto')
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
      pendingLayout.current = null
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
    if (epubReady && rendition.current) epubColors(rendition.current, preferences.theme)
  }, [epubReady, preferences.theme])

  const { size, font, spacing } = preferences
  useEffect(() => {
    if (!epubReady || !width || !height) return
    let obsolete = false

    // The same queue handles page navigation, so a resize cannot overwrite a new reading position.
    const timeout = window.setTimeout(() => {
      void queueEpub(async (view) => {
        // Let epub.js finish any navigation from internal book links before replacing its views.
        await view.q.enqueue(() => {})
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        const previous = appliedLayout.current
        if (obsolete || view !== rendition.current || !previous || !area.current?.clientWidth) return
        if (!epubPosition.current) {
          await view.reportLocation()
          await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        }
        const target = epubPosition.current?.anchor
        if (!target || obsolete || view !== rendition.current) return
        const dimensionsChanged = width !== previous.width || height !== previous.height
        const typographyChanged =
          size !== previous.size || font !== previous.font || spacing !== previous.spacing
        if (!dimensionsChanged && !typographyChanged && columns === previous.columns && !epubNeedsDisplay.current)
          return

        const phase = { displayed: false }
        pendingLayout.current = phase
        epubNeedsDisplay.current = false
        const layout = { width, height, size, font, spacing, columns }
        appliedLayout.current = layout
        try {
          view.clear()
          if (typographyChanged) epubTypography(view, layout)
          if (columns !== previous.columns) view.spread(columns === 1 ? 'none' : 'auto')
          if (dimensionsChanged) {
            // The epub.js runtime accepts a CFI here. Its bundled types only list the dimensions.
            const resize = view.resize as (width: number, height: number, anchor: string) => void
            resize.call(view, width, height, target)
          } else {
            await view.display(target)
          }
          await view.reportLocation()
          await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        } finally {
          if (pendingLayout.current === phase) {
            pendingLayout.current = null
            // The reading area may disappear before epub.js reports a visible page.
            epubNeedsDisplay.current = !area.current?.clientWidth
          }
        }
      }).catch(() => {
        if (!obsolete)
          callbacks.current.onError?.('Não foi possível repaginar este EPUB. Tente abrir novamente.')
      })
    }, 120)
    return () => {
      obsolete = true
      window.clearTimeout(timeout)
    }
  }, [epubReady, width, height, size, font, spacing, columns, queueEpub])
  useEffect(() => {
    const book = epub.current
    const view = rendition.current
    if (!epubReady || !book || !view) return
    let active = true
    async function restoreHighlights() {
      const next = new Map<string, string>()
      for (const item of highlights) {
        if (!item.endPosition) continue
        try {
          const range = await epubHighlightRange(book!, item.startPosition, item.endPosition)
          if (range && !next.has(range)) next.set(range, item.color)
        } catch {
          // A range pointing at an older edition may no longer exist.
        }
        if (!active || view !== rendition.current) return
      }
      const applied = epubHighlights.current
      for (const [range, color] of applied) {
        if (next.get(range) !== color) view!.annotations.remove(range, 'highlight')
      }
      for (const [range, color] of next) {
        if (applied.get(range) !== color)
          view!.annotations.highlight(range, undefined, undefined, 'orelha-epub-highlight', {
            fill: color,
            'fill-opacity': '0.4',
            'pointer-events': 'none',
          })
      }
      epubHighlights.current = next
    }
    void restoreHighlights()
    return () => { active = false }
  }, [epubReady, highlights])

  useEffect(() => {
    const layer = pdfText.current
    if (!layer || !renderedText) {
      setPdfMarks([])
      return
    }
    const origin = layer.parentElement!.getBoundingClientRect()
    const marks: PdfMark[] = []
    for (const item of highlights) {
      const range = pdfHighlightRange(layer, renderedText.page, item)
      if (!range) continue
      const seen = new Set<string>()
      for (const rect of range.getClientRects()) {
        if (!rect.width || !rect.height) continue
        const left = rect.left - origin.left
        const top = rect.top - origin.top
        const key = `${left}:${top}:${rect.width}:${rect.height}`
        if (seen.has(key)) continue
        seen.add(key)
        marks.push({ key: `${item.id}:${key}`, left, top, width: rect.width, height: rect.height, color: item.color })
      }
    }
    setPdfMarks(marks)
  }, [highlights, renderedText])

  useEffect(() => {
    if (!renderedText || !pdfText.current) return
    const layer = pdfText.current
    function saveSelection() {
      const selection = document.getSelection()
      if (selection?.anchorNode && layer.contains(selection.anchorNode))
        selectedPdf.current = pdfExcerpt(layer, renderedText!.page, selection)
    }
    document.addEventListener('selectionchange', saveSelection)
    return () => document.removeEventListener('selectionchange', saveSelection)
  }, [renderedText])

  useEffect(() => {
    if (!doc || doc.kind !== 'pdf' || !pdf.current || loading) return
    let active = true
    let render: import('pdfjs-dist').RenderTask | undefined
    let textLayer: import('pdfjs-dist').TextLayer | undefined
    setRenderedText(null)
    pdfText.current?.replaceChildren()
    async function draw() {
      try {
        const p = await pdf.current!.getPage(page)
        if (!active || !canvas.current || !area.current) return
        const natural = p.getViewport({ scale: 1 })
        const surface = area.current
        const padding = window.getComputedStyle(surface)
        const availableWidth = surface.clientWidth - parseFloat(padding.paddingLeft) - parseFloat(padding.paddingRight)
        const availableHeight = surface.clientHeight - parseFloat(padding.paddingTop) - parseFloat(padding.paddingBottom)
        const fitHeight = fullscreen || window.matchMedia('(orientation: landscape) and (max-height: 560px)').matches
        const scale = Math.max(0.05, Math.min(2, availableWidth / natural.width,
          fitHeight ? availableHeight / natural.height : Infinity))
        const viewport = p.getViewport({ scale })
        const element = canvas.current
        if (fullscreen && !pdfWasFullscreen.current && displayedPdfPage.current === page) {
          normalPdfScroll.current = { page, fraction: surface.scrollTop / Math.max(1, element.clientHeight) }
        }
        pdfWasFullscreen.current = fullscreen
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
        const layer = pdfText.current
        if (layer) {
          try {
            const content = await p.getTextContent()
            if (!active) return
            const { TextLayer } = await import('pdfjs-dist')
            if (!active) return
            layer.style.setProperty('--total-scale-factor', String(viewport.scale * viewport.userUnit))
            textLayer = new TextLayer({ textContentSource: content, container: layer, viewport })
            await textLayer.render()
            if (!active) return
            setRenderedText({ page })
          } catch {
            if (!active) return
            layer.replaceChildren()
          }
        }
        if (displayedPdfPage.current !== page) {
          surface.scrollTop = 0
          normalPdfScroll.current = null
        } else if (!fullscreen && normalPdfScroll.current?.page === page) {
          surface.scrollTop = normalPdfScroll.current.fraction * element.clientHeight
          normalPdfScroll.current = null
        }
        displayedPdfPage.current = page
        const text = `Página ${page} de ${total}`

        callbacks.current.onPosition?.({
          position: `page:${page}`,
          percentage: total > 1 ? Math.round(((page - 1) / (total - 1)) * 10000) / 100 : 100,
          page,
          totalPages: total,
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
      textLayer?.cancel()
    }
  }, [doc, page, total, loading, width, height, fullscreen])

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
                onReset?.()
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
          <div
            className={'local-render-area' + (doc.kind === 'pdf' ? ' is-pdf' : '')}
            ref={area}
          >
            {doc.kind === 'pdf' && (
              <div className="pdf-page">
                <canvas ref={canvas} aria-label={'Página ' + page + ' do PDF'} />
                {remote && (
                  <div className="pdf-highlight-layer" aria-hidden="true">
                    {pdfMarks.map(({ key, color, ...rect }) => (
                      <span key={key} style={{ ...rect, backgroundColor: color }} />
                    ))}
                  </div>
                )}
                <div
                  className="pdf-text-layer"
                  ref={pdfText}
                  onPointerDown={() => { selectedPdf.current = null }}
                />
              </div>
            )}
          </div>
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
