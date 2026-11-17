'use client'
import { useEffect, useRef, useState } from 'react'
import type { ReaderPreferences } from '@/lib/demo-state'
import { Button } from './ui/button'
import { ChevronLeft, ChevronRight, FileUp } from 'lucide-react'
type Local = { file: File; kind: 'epub' | 'pdf' }
export function LocalDocument({ preferences }: { preferences: ReaderPreferences }) {
  const [doc, setDoc] = useState<Local | null>(null)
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
    setError('')
    setLoading(true)
    setPage(1)
    setTotal(1)
    setEpubReady(false)
    setLabel('')
    let localBook: import('epubjs').Book | null = null
    let localPdf: import('pdfjs-dist').PDFDocumentProxy | null = null
    let task: import('pdfjs-dist').PDFDocumentLoadingTask | null = null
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
          if (!active) return
          const view = localBook.renderTo(area.current!, {
            width: '100%',
            height: '100%',
            spread: preferences.columns === 1 ? 'none' : 'auto',
            allowScriptedContent: false,
          })
          rendition.current = view
          view.on('displayError', () => {
            if (active) {
              setError('Não foi possível exibir este EPUB. Tente outro arquivo.')
              setLoading(false)
            }
          })
          await view.display()
          if (!active) return
          setEpubReady(true)
          view.on(
            'relocated',
            (location: { start?: { displayed?: { page: number; total: number } } }) => {
              if (active)
                setLabel(
                  location.start?.displayed
                    ? `Seção: página ${location.start.displayed.page} de ${location.start.displayed.total}`
                    : 'Arquivo EPUB',
                )
            },
          )
          setLabel('Arquivo EPUB · navegue pelas setas')
        } else {
          const pdfjs = await import('pdfjs-dist')
          if (!active) return
          pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
          task = pdfjs.getDocument({ data: bytes })
          localPdf = await task.promise
          if (!active) {
            await task!.destroy()
            return
          }
          pdf.current = localPdf
          setTotal(localPdf.numPages)
        }
      } catch {
        if (active)
          setError(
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
    if (!epubReady || !rendition.current) return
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
        const scale = Math.min(2, (area.current.clientWidth - 32) / natural.width)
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
      } catch (err) {
        if (active && !(err instanceof Error && err.name === 'RenderingCancelledException'))
          setError('Não foi possível renderizar esta página.')
      }
    }
    void draw()
    return () => {
      active = false
      render?.cancel()
    }
  }, [doc, page, loading, width])
  return (
    <div className="local-document">
      <div className="local-file-bar">
        <label className="upload-label">
          <FileUp size={18} />
          {doc ? 'Trocar arquivo' : 'Abrir EPUB ou PDF'}
          <input
            type="file"
            accept=".epub,.pdf,application/epub+zip,application/pdf"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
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
              setDoc({ file, kind })
            }}
          />
        </label>
        <span>{doc?.file.name ?? 'O arquivo permanece no seu dispositivo.'}</span>
      </div>
      {error && (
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
          <div className="local-file-controls">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Página anterior do arquivo"
              disabled={loading || !!error || (doc.kind === 'pdf' && page === 1)}
              onClick={() =>
                doc.kind === 'epub'
                  ? void rendition.current?.prev()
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
                  ? void rendition.current?.next()
                  : setPage((p) => Math.min(total, p + 1))
              }
            >
              <ChevronRight />
            </Button>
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
