'use client'
import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  List,
  Search,
  Bookmark,
  NotebookPen,
  Maximize2,
  Minimize2,
  Focus,
  ChevronLeft,
  ChevronRight,
  X,
  Trash2,
} from 'lucide-react'
import type { Book } from '@/lib/books'
import { chapters, samplePages } from '@/lib/books'
import { normalize } from '@/lib/utils'
import type { ReaderPreferences, ReaderTheme } from '@/lib/demo-state'
import { useStore } from './store-provider'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { LocalDocument } from './local-document'
type Panel = 'contents' | 'search' | 'notes' | 'appearance' | null
const themes: { id: ReaderTheme; name: string }[] = [
  { id: 'paper', name: 'Papel' },
  { id: 'blue', name: 'Orelha' },
  { id: 'white', name: 'Branco' },
  { id: 'black', name: 'Preto' },
]
function Highlight({ text, query }: { text: string; query: string }) {
  const index = normalize(text).indexOf(normalize(query))
  if (!query.trim() || index < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + query.length)}</mark>
      {text.slice(index + query.length)}
    </>
  )
}
export function Reader({ book, restart = false }: { book?: Book; restart?: boolean }) {
  const { state, setState, notify, ready } = useStore()
  const [page, setPage] = useState(() =>
    restart ? 0 : book ? (state.progress[book.id]?.page ?? 0) : 0,
  )
  const [panel, setPanel] = useState<Panel>(null)
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  const [focus, setFocus] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenAvailable, setFullscreenAvailable] = useState(false)
  const [positionReady, setPositionReady] = useState(false)
  const [wide, setWide] = useState(false)
  const shell = useRef<HTMLElement>(null)
  const restoredBook = useRef<string | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const panelRef = useRef<HTMLElement>(null)
  const preferences = state.reader
  const spread = wide && !panel && preferences.columns === 2 ? 2 : 1
  const end = Math.min(11, page + spread - 1)
  const saved = book ? (state.bookmarks[book.id] ?? []) : []
  const allowed = !book || state.owned.includes(book.id)
  const reachedPage = useRef(-1)
  useEffect(() => {
    if (!ready) return
    const key = `${book?.id ?? 'local'}:${restart}`
    if (restoredBook.current === key) return
    restoredBook.current = key
    reachedPage.current = -1
    setPage(restart ? 0 : book ? (state.progress[book.id]?.page ?? 0) : 0)
    setPositionReady(true)
  }, [ready, book, restart, state.progress])
  useEffect(() => {
    setFullscreenAvailable(!!document.fullscreenEnabled && !!shell.current?.requestFullscreen)
    const change = () => setFullscreen(document.fullscreenElement === shell.current)
    document.addEventListener('fullscreenchange', change)
    return () => document.removeEventListener('fullscreenchange', change)
  }, [])
  useEffect(() => {
    const media = matchMedia('(min-width: 1000px)')
    const change = () => setWide(media.matches)
    change()
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    if (!book || !allowed || !ready || !positionReady) return
    const percentage = end === 11 ? 100 : page === 0 ? 0 : Math.round(((page + 1) / 12) * 100)
    // Opening a panel must not rewrite an unchanged reading position or undo completion.
    if (reachedPage.current === page && percentage < 100) return
    reachedPage.current = page
    setState((s) => ({
      ...s,
      progress: { ...s.progress, [book.id]: { page, percentage, updatedAt: Date.now() } },
    }))
  }, [page, book, end, setState, allowed, ready, positionReady])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (panel) {
          setPanel(null)
          requestAnimationFrame(() => opener.current?.focus())
        } else setFocus(false)
        return
      }
      if (
        !book ||
        !allowed ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName) ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        setPage((p) => Math.min(11, p + spread))
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setPage((p) => Math.max(0, p - spread))
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [panel, spread, book, allowed])
  useEffect(() => {
    if (panel) panelRef.current?.querySelector<HTMLElement>('input,button,select')?.focus()
  }, [panel])
  function toggle(next: Panel, button: HTMLElement) {
    opener.current = button
    setPanel((p) => (p === next ? null : next))
  }
  function close() {
    setPanel(null)
    requestAnimationFrame(() => opener.current?.focus())
  }
  function settings(patch: Partial<ReaderPreferences>) {
    setState((s) => ({ ...s, reader: { ...s.reader, ...patch } }))
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === shell.current) await document.exitFullscreen()
      else await shell.current?.requestFullscreen()
    } catch {
      notify('Não foi possível abrir a tela cheia. Você pode usar o modo foco.')
    }
  }
  function bookmark() {
    if (!book) return
    setState((s) => ({
      ...s,
      bookmarks: {
        ...s.bookmarks,
        [book.id]: saved.includes(page)
          ? saved.filter((p) => p !== page)
          : [...saved, page].sort((a, b) => a - b),
      },
    }))
    notify(saved.includes(page) ? 'Marcador removido.' : 'Página marcada.')
  }
  const matches = query.trim()
    ? samplePages
        .map((text, i) => ({ text, i }))
        .filter((p) => normalize(p.text).includes(normalize(query)))
    : []
  if (!allowed)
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
            <>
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
                aria-label={saved.includes(page) ? 'Remover marcador' : 'Marcar página'}
                aria-pressed={saved.includes(page)}
                title={saved.includes(page) ? 'Remover marcador' : 'Marcar página'}
                onClick={bookmark}
              >
                <Bookmark size={21} fill={saved.includes(page) ? 'currentColor' : 'none'} />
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
            </>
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
        </div>
      </header>
      <div className={'reader-body ' + (panel ? 'has-panel' : '')}>
        {panel && (
          <aside
            id="reader-side-panel"
            className="reader-panel"
            ref={panelRef}
            aria-label={
              panel === 'appearance'
                ? 'Aparência do leitor'
                : panel === 'contents'
                  ? 'Sumário'
                  : panel === 'search'
                    ? 'Busca no livro'
                    : 'Notas e marcadores'
            }
          >
            <div className="reader-panel-heading">
              <h2>
                {panel === 'appearance'
                  ? 'Aparência'
                  : panel === 'contents'
                    ? 'Sumário'
                    : panel === 'search'
                      ? 'Buscar no livro'
                      : 'Notas e marcadores'}
              </h2>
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
                    min="16"
                    max="26"
                    value={preferences.size}
                    onChange={(e) => settings({ size: Number(e.target.value) })}
                  />
                </label>
                <label className="field">
                  Espaçamento
                  <select
                    value={preferences.spacing}
                    onChange={(e) => settings({ spacing: Number(e.target.value) })}
                  >
                    <option value="1.5">Compacto</option>
                    <option value="1.75">Confortável</option>
                    <option value="2">Amplo</option>
                  </select>
                </label>
                <fieldset>
                  <legend>Páginas na tela</legend>
                  <div className="reader-choice-row">
                    <Button
                      variant="outline"
                      aria-pressed={preferences.columns === 1}
                      onClick={() => settings({ columns: 1 })}
                    >
                      Uma
                    </Button>
                    <Button
                      variant="outline"
                      aria-pressed={preferences.columns === 2}
                      onClick={() => settings({ columns: 2 })}
                    >
                      Duas
                    </Button>
                  </div>
                  <p className="reader-help">
                    Duas páginas quando houver espaço. O PDF mantém a apresentação original.
                  </p>
                </fieldset>
              </>
            ) : panel === 'contents' ? (
              <nav aria-label="Capítulos">
                {chapters.map((chapter, i) => (
                  <button
                    type="button"
                    className="chapter-link"
                    key={chapter}
                    aria-current={Math.floor(page / 4) === i ? 'page' : undefined}
                    onClick={() => {
                      setPage(i * 4)
                      close()
                    }}
                  >
                    <small>Capítulo {i + 1}</small>
                    {chapter}
                  </button>
                ))}
              </nav>
            ) : panel === 'search' ? (
              <>
                <label className="field">
                  Pesquisar texto
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Digite uma palavra"
                  />
                </label>
                <p className="reader-help" role="status">
                  {query.trim()
                    ? `${matches.length} páginas encontradas`
                    : 'Encontre uma palavra ou trecho nesta amostra.'}
                </p>
                {matches.map((match) => (
                  <button
                    className="reader-search-result"
                    type="button"
                    key={match.i}
                    onClick={() => {
                      setPage(match.i)
                      close()
                    }}
                  >
                    <strong>Página {match.i + 1}</strong>
                    <span>
                      {match.text.slice(
                        Math.max(0, normalize(match.text).indexOf(normalize(query)) - 30),
                        normalize(match.text).indexOf(normalize(query)) + 100,
                      )}
                      …
                    </span>
                  </button>
                ))}
              </>
            ) : (
              <>
                <h3>Marcadores</h3>
                {!saved.length && (
                  <p className="reader-help">Use o ícone de marcador para guardar uma página.</p>
                )}
                {saved.map((p) => (
                  <div className="reader-note" key={p}>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setPage(p)
                        close()
                      }}
                    >
                      Página {p + 1}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={'Remover marcador da página ' + (p + 1)}
                      onClick={() =>
                        setState((s) => ({
                          ...s,
                          bookmarks: { ...s.bookmarks, [book!.id]: saved.filter((v) => v !== p) },
                        }))
                      }
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                ))}
                <h3 className="reader-notes-heading">Notas</h3>
                <label className="field">
                  Nota para a página {page + 1}
                  <textarea
                    value={draft}
                    maxLength={2000}
                    rows={4}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                </label>
                <Button
                  className="w-full mt-3"
                  disabled={!draft.trim()}
                  onClick={() => {
                    setState((s) => ({
                      ...s,
                      notes: [
                        ...s.notes,
                        { id: crypto.randomUUID(), bookId: book!.id, page, text: draft.trim() },
                      ],
                    }))
                    setDraft('')
                    notify('Nota salva neste navegador.')
                  }}
                >
                  Salvar nota
                </Button>
                {!state.notes.some((note) => note.bookId === book?.id) && (
                  <p className="reader-help">Suas notas ficam guardadas neste navegador.</p>
                )}
                {state.notes
                  .filter((n) => n.bookId === book?.id)
                  .map((note) => (
                    <div className="reader-note-entry" key={note.id}>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setPage(note.page)
                          close()
                        }}
                      >
                        Página {note.page + 1}
                      </Button>
                      <p>{note.text}</p>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Remover nota"
                        onClick={() =>
                          setState((s) => ({
                            ...s,
                            notes: s.notes.filter((n) => n.id !== note.id),
                          }))
                        }
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  ))}
              </>
            )}
          </aside>
        )}
        <section className="reader-document" aria-label="Conteúdo da leitura">
          {book ? (
            <>
              <div className="demo-reader-label">Amostra demonstrativa · texto fictício</div>
              <div
                className={'reader-pages ' + (spread === 2 ? 'two-pages' : 'one-page')}
                key={page}
                data-testid="reader-pages"
              >
                {Array.from({ length: end - page + 1 }, (_, offset) => page + offset).map(
                  (index) => (
                    <article className="reader-page" key={index}>
                      {index % 4 === 0 && (
                        <div className="chapter-title">
                          <span>Capítulo {Math.floor(index / 4) + 1}</span>
                          <h2>{chapters[Math.floor(index / 4)]}</h2>
                        </div>
                      )}
                      {samplePages[index].split('\n').map((text, i) => (
                        <p key={i}>
                          <Highlight text={text} query={query} />
                        </p>
                      ))}
                      <span className="page-number">{index + 1}</span>
                    </article>
                  ),
                )}
              </div>
            </>
          ) : (
            <LocalDocument preferences={preferences} />
          )}
        </section>
      </div>
      {book && (
        <footer className="reader-footer">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Página anterior"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - spread))}
          >
            <ChevronLeft size={25} />
          </Button>
          <label className="reader-position">
            <span>
              Página {page + 1}
              {end > page ? '–' + (end + 1) : ''} de 12
            </span>
            <input
              aria-label="Posição no livro"
              type="range"
              min="0"
              max="11"
              value={page}
              onChange={(e) => setPage(Number(e.target.value))}
            />
          </label>
          <span className="reader-percentage">{state.progress[book.id]?.percentage ?? 0}%</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Próxima página"
            disabled={end === 11}
            onClick={() => setPage((p) => Math.min(11, p + spread))}
          >
            <ChevronRight size={25} />
          </Button>
        </footer>
      )}
    </main>
  )
}
