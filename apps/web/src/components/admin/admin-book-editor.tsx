import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { api, assetUrl, payload, uploadForm, type UploadProgress } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AdminListFeedback, AdminPagination, adminError, useAdminList } from './admin-list'
import type { AdminBook } from './admin-books'
import styles from './admin.module.css'

type Option = { id: number; name: string }
type Media = 'cover' | 'ebook'

const metadataFields = ['title', 'publisher', 'isbn', 'language', 'pageCount', 'publicationYear'] as const
type MetadataField = (typeof metadataFields)[number]
type EbookSuggestion = Partial<Pick<AdminBook, MetadataField>> & {
  format?: 'pdf' | 'epub'
  authors?: string[]
  matchedAuthors?: Option[]
  unresolvedAuthors?: string[]
}

function Relations({ label, endpoint, linked, ids, onChange }: {
  label: string
  endpoint: string
  linked: Option[]
  ids: number[]
  onChange: (ids: number[]) => void
}) {
  const [query, setQuery] = useState('')
  const [names, setNames] = useState<Record<number, string>>({})
  const selectedNames: Record<number, string> = {
    ...Object.fromEntries(linked.map(({ id, name }) => [id, name])),
    ...names,
  }
  const filters = query.trim() ? new URLSearchParams({ search: query.trim() }).toString() : ''
  const list = useAdminList<Option>(endpoint, filters, 10)

  function toggle(option: Option, checked: boolean) {
    if (checked) setNames((previous) => ({ ...previous, [option.id]: option.name }))
    onChange(checked ? [...ids, option.id] : ids.filter((value) => value !== option.id))
  }

  return (
    <fieldset className="grid min-w-0 gap-2">
      <legend className="mb-1 text-sm">{label}</legend>
      <Input type="search" className="text-sm" aria-label={`Filtrar ${label.toLowerCase()}`}
        value={query} maxLength={255} onChange={(event) => { list.setPage(1); setQuery(event.target.value) }} />
      <div className="grid max-h-36 content-start gap-2 overflow-auto rounded-lg border border-border bg-background px-3 py-2">
        <AdminListFeedback {...list} />
        {list.rows.map(({ id, name }) => (
          <label key={id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={ids.includes(id)} className="accent-primary"
              onChange={(event) => toggle({ id, name }, event.target.checked)} />
            <span className="break-all">{name}</span>
          </label>
        ))}
        {!list.loading && !list.error && !list.rows.length && <p className="text-sm text-muted-foreground">Nenhum registro encontrado.</p>}
      </div>
      <AdminPagination {...list} label={`Paginação de ${label.toLowerCase()}`} />
      {!!ids.length && (
        <ul className="flex flex-wrap gap-2" aria-label={`${label} selecionados`}>
          {ids.map((id) => (
            <li key={id}>
              <Button type="button" variant="secondary" size="sm" className="text-left"
                aria-label={`Remover vínculo com ${selectedNames[id] ?? `#${id}`}`}
                onClick={() => onChange(ids.filter((value) => value !== id))}>
                {selectedNames[id] ?? `#${id}`} <span aria-hidden>×</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  )
}

export function AdminBookEditor({ book, busy, setBusy, close, onSave, onMedia, onDelete }: {
  book: AdminBook
  busy: boolean
  setBusy: (value: boolean) => void
  close: () => void
  onSave: (book: AdminBook) => void
  onMedia: (book: AdminBook) => void
  onDelete: () => void
}) {
  const [authorIds, setAuthorIds] = useState(book.authorIds)
  const [suggestedAuthors, setSuggestedAuthors] = useState<Option[]>([])
  const suggestedAuthorIds = useRef<number[]>([])
  const [categoryIds, setCategoryIds] = useState(book.categoryIds)
  const [error, setError] = useState('')
  const [mediaError, setMediaError] = useState('')
  const [mediaNotice, setMediaNotice] = useState('')
  const [ebookLimit, setEbookLimit] = useState<number>()
  const [action, setAction] = useState<'save' | 'delete' | 'inspect' | Media>()
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>()
  const uploadController = useRef<AbortController>(null)
  const coverObjectUrl = useRef<string | undefined>(undefined)
  const [coverPreview, setCoverPreview] = useState<string>()
  const title = useRef<HTMLHeadingElement>(null)
  const detailsForm = useRef<HTMLFormElement>(null)
  const suggestedFields = useRef<Partial<Record<MetadataField, string>>>({})
  const canPublish = !!book.coverUrl && book.hasEbook && !!book.format

  const files = {
    cover: { label: 'Capa', accept: '.jpg,.jpeg,.png,.webp', limit: 2, hint: 'JPG, PNG ou WebP até 2 MB.' },
    ebook: {
      label: 'E-book', accept: '.pdf,.epub', limit: ebookLimit,
      hint: ebookLimit === undefined ? 'EPUB ou PDF.' : `EPUB ou PDF até ${ebookLimit} MB.`,
    },
  }

  useLayoutEffect(() => title.current?.focus(), [])
  useEffect(() => () => {
    uploadController.current?.abort()
    if (coverObjectUrl.current) URL.revokeObjectURL(coverObjectUrl.current)
  }, [])

  function previewCover(file?: File) {
    if (coverObjectUrl.current) URL.revokeObjectURL(coverObjectUrl.current)
    coverObjectUrl.current = file?.size && file.size <= files.cover.limit * 1024 * 1024 &&
      /\.(jpe?g|png|webp)$/i.test(file.name) ? URL.createObjectURL(file) : undefined
    setCoverPreview(coverObjectUrl.current)
  }

  useEffect(() => {
    const controller = new AbortController()
    api<{ data: { ebookMaxSizeMb: number } }>('/books/upload-limits', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setEbookLimit(data.ebookMaxSizeMb)
      })
      .catch(() => {
        // A API ainda valida o upload se a consulta ao limite falhar.
      })
    return () => controller.abort()
  }, [book.id])

  async function inspectFile(file: File) {
    if (busy) return
    setMediaError('')
    setMediaNotice('')
    if (ebookLimit !== undefined && file.size > ebookLimit * 1024 * 1024) {
      setMediaError('O arquivo excede o limite de ' + ebookLimit + ' MB.')
      return
    }
    const controller = new AbortController()
    uploadController.current = controller
    const form = new FormData()
    form.append('ebook', file)
    setAction('inspect')
    setBusy(true)
    try {
      const suggestion = payload<EbookSuggestion>(await uploadForm('/books/ebook-metadata', form, {
        signal: controller.signal,
        onProgress: setUploadProgress,
      }))
      if (controller.signal.aborted) return
      for (const name of metadataFields) {
        const input = detailsForm.current?.elements.namedItem(name)
        if (!(input instanceof HTMLInputElement)) continue
        if (input.value && input.value !== suggestedFields.current[name]) continue
        input.value = String(suggestion[name] ?? '')
        suggestedFields.current[name] = input.value
      }
      const matched = suggestion.matchedAuthors ?? []
      const manualIds = authorIds.filter((id) => !suggestedAuthorIds.current.includes(id))
      suggestedAuthorIds.current = matched.map(({ id }) => id).filter((id) => !manualIds.includes(id))
      setAuthorIds([...manualIds, ...suggestedAuthorIds.current])
      setSuggestedAuthors(matched)
      const pages = suggestion.pageCount
        ? suggestion.pageCount + (suggestion.pageCount === 1 ? ' página detectada.' : ' páginas detectadas.')
        : suggestion.format === 'epub'
          ? 'Este EPUB não traz uma paginação de referência. Informe as páginas da edição.'
          : 'Não foi possível obter a contagem de páginas. Informe as páginas da edição.'
      const messages = [pages]
      if (matched.length) messages.push('Selecionados em Autores: ' + matched.map(({ name }) => name).join(', ') + '.')
      const unresolved = suggestion.unresolvedAuthors ?? suggestion.authors ?? []
      if (unresolved.length) messages.push('Confira em Autores: ' + unresolved.join(', ') + '.')
      setMediaNotice(messages.join(' '))
    } catch (cause) {
      if (!controller.signal.aborted) setMediaError(adminError(cause, 'Não foi possível ler os dados do e-book.'))
    } finally {
      uploadController.current = null
      setUploadProgress(undefined)
      setAction(undefined)
      setBusy(false)
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const text = (key: string) => String(form.get(key) ?? '').trim()
    const sortIds = (ids: number[]) => [...ids].sort((a, b) => a - b)
    const values = {
      title: text('title'), subtitle: text('subtitle') || null, isbn: text('isbn') || null,
      synopsis: text('synopsis'), language: text('language'), publisher: text('publisher'),
      pageCount: Number(text('pageCount')), publicationYear: Number(text('publicationYear')),
      price: Number(text('price')), promoPrice: text('promoPrice') ? Number(text('promoPrice')) : null,
      status: text('status'), authorIds: sortIds(authorIds), categoryIds: sortIds(categoryIds),
    }
    if (values.status === 'published' && (!canPublish || !authorIds.length || !categoryIds.length)) {
      setError('Para publicar, envie a capa e o e-book e selecione pelo menos um autor e uma categoria.')
      return
    }
    const comparable = (value: unknown) => Array.isArray(value)
      ? JSON.stringify(sortIds(value))
      : String(value ?? '').replace(/\r\n?/g, '\n').trim()
    const json = book.id
      ? Object.fromEntries(Object.entries(values).filter(([key, value]) => comparable(value) !== comparable(book[key as keyof AdminBook])))
      : values

    setError('')
    if (!Object.keys(json).length) {
      close()
      return
    }
    setBusy(true)
    setAction('save')
    try {
      const result = await api(book.id ? `/books/${book.id}` : '/books', {
        method: book.id ? 'PATCH' : 'POST', json,
      })
      onSave(payload<AdminBook>(result))
    } catch (cause) {
      setError(adminError(cause, 'Não foi possível salvar o livro.'))
    } finally {
      setAction(undefined)
      setBusy(false)
    }
  }

  async function removeBook() {
    if (busy || !window.confirm(`Excluir “${book.title}” do catálogo?`)) return
    setBusy(true)
    setAction('delete')
    setError('')
    try {
      await api(`/books/${book.id}`, { method: 'DELETE' })
      onDelete()
    } catch (cause) {
      setError(adminError(cause, 'Não foi possível excluir o livro.'))
    } finally {
      setAction(undefined)
      setBusy(false)
    }
  }

  async function updateMedia(kind: Media, form?: HTMLFormElement) {
    if (busy) return
    const { limit } = files[kind]
    setMediaNotice('')
    setMediaError('')
    const body = form ? new FormData(form) : undefined
    if (body) {
      const file = body.get(kind)
      if (!(file instanceof File) || file.size === 0) {
        setMediaError('Selecione um arquivo válido.')
        return
      }
      if (limit !== undefined && file.size > limit * 1024 * 1024) {
        setMediaError(`O arquivo excede o limite de ${limit} MB.`)
        return
      }
    } else {
      const message = kind === 'ebook'
        ? 'Remover o e-book? Quem tem licença ficará sem acesso ao arquivo até que você envie outro.'
        : 'Remover a capa deste livro?'
      if (!window.confirm(message)) return
    }
    const controller = body ? new AbortController() : null
    uploadController.current = controller
    if (controller) setUploadProgress({ phase: 'sending', percent: null })
    setBusy(true)
    setAction(kind)
    try {
      const path = `/books/${book.id}/${kind}`
      const result = body && controller
        ? await uploadForm(path, body, { signal: controller.signal, onProgress: setUploadProgress })
        : await api(path, { method: 'DELETE' })
      if (controller?.signal.aborted) return
      const updated = payload<AdminBook>(result)
      const pageCountChanged = kind === 'ebook' && updated.pageCount !== book.pageCount
      if (pageCountChanged) {
        const input = detailsForm.current?.elements.namedItem('pageCount')
        if (input instanceof HTMLInputElement) input.value = String(updated.pageCount)
      }
      onMedia(updated)
      form?.reset()
      if (kind === 'cover' && form) previewCover()
      setMediaNotice(form ? (kind === 'cover' ? 'Capa atualizada.' : pageCountChanged
        ? 'E-book atualizado. Contagem de páginas atualizada para ' + updated.pageCount + '.'
        : 'E-book atualizado.') : 'Arquivo removido.')
    } catch (cause) {
      if (!controller?.signal.aborted)
        setMediaError(adminError(cause, 'Não foi possível atualizar o arquivo.'))
    } finally {
      uploadController.current = null
      setUploadProgress(undefined)
      setAction(undefined)
      setBusy(false)
    }
  }

  return (
    <section className={`${styles.panel} grid max-w-4xl gap-6 p-4 sm:p-5`} aria-label={book.id ? 'Editar livro' : 'Novo livro'}>
      <h2 ref={title} tabIndex={-1} className={styles.sectionTitle}>{book.id ? `Editar ${book.title}` : 'Novo livro'}</h2>
      {!book.id && (
        <div className="grid gap-2 border-b border-border pb-4">
          <label className="grid gap-1 text-sm">
            Preencher dados pelo e-book
            <Input
              type="file"
              accept={files.ebook.accept}
              disabled={busy}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0]
                if (file) void inspectFile(file)
                event.currentTarget.value = ''
              }}
            />
          </label>
          <p className="text-xs text-muted-foreground">
            Revise os campos detectados. Depois de salvar, envie o e-book na seção Arquivos.
          </p>
          {action === 'inspect' && (
            <p role="status" className="text-sm text-muted-foreground">
              {uploadProgress?.phase === 'processing' ? 'Lendo dados do e-book…' : 'Enviando arquivo para análise…'}
            </p>
          )}
          {mediaError && <p role="alert" className="text-sm text-destructive">{mediaError}</p>}
          {mediaNotice && <p role="status" className="text-sm text-muted-foreground">{mediaNotice}</p>}
        </div>
      )}
      {book.id > 0 && (
        <div className="grid gap-3 border-b border-border pb-5">
          <h3 className={styles.sectionTitle}>Arquivos</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {(['cover', 'ebook'] as const).map((kind) => {
              const file = files[kind]
              const uploaded = kind === 'cover' ? !!book.coverUrl : book.hasEbook
              const progress = action === kind ? uploadProgress : undefined
              const processing = progress?.phase === 'processing'
              const percent = progress?.phase === 'sending' ? progress.percent : null
              return (
                <form key={kind} className="grid min-w-0 content-start gap-2" onSubmit={(event) => { event.preventDefault(); void updateMedia(kind, event.currentTarget) }}>
                  <label className="grid min-w-0 gap-1 text-sm">
                    {file.label}
                    <Input type="file" name={kind} accept={file.accept} required disabled={busy}
                      onChange={kind === 'cover' ? (event) => previewCover(event.currentTarget.files?.[0]) : undefined}
                      className="min-w-0 text-sm file:mr-2 file:rounded file:bg-secondary file:px-2 file:py-1 file:text-foreground" />
                  </label>
                  <p className="text-xs text-muted-foreground">
                    {uploaded ? (kind === 'cover' ? 'Capa cadastrada. ' : `Arquivo ${book.format?.toUpperCase() ?? ''} cadastrado. `) : ''}
                    {file.hint}
                  </p>
                  {kind === 'cover' && (coverPreview || book.coverUrl) && (
                    <figure className="flex items-center gap-3 py-1">
                      <img className="h-20 w-14 shrink-0 rounded object-contain object-left"
                        src={coverPreview ?? assetUrl(book.coverUrl)}
                        alt={coverPreview ? 'Prévia da capa selecionada' : 'Capa atual'} />
                      <figcaption className="text-xs text-muted-foreground">
                        {coverPreview ? 'Prévia · Aguardando envio' : 'Capa atual'}
                      </figcaption>
                    </figure>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" variant="outline" disabled={busy}>Enviar {file.label.toLowerCase()}</Button>
                    {uploaded && book.status !== 'published' && (
                      <Button type="button" variant="destructive" disabled={busy} onClick={() => updateMedia(kind)}>
                        {action === kind && !progress ? 'Removendo…' : `Remover ${file.label.toLowerCase()}`}
                      </Button>
                    )}
                  </div>
                  {progress && (
                    <div className="grid gap-1.5 py-1">
                      <div className="flex justify-between gap-2 text-sm text-muted-foreground">
                        <span role="status">
                          {processing ? 'Arquivo enviado. Processando…' : 'Enviando arquivo…'}
                        </span>
                        {!processing && percent !== null && <span aria-hidden="true">{percent}%</span>}
                      </div>
                      <progress
                        className={styles.uploadProgress}
                        aria-label={`Progresso do envio de ${file.label.toLowerCase()}`}
                        max={100}
                        value={processing ? 100 : percent ?? undefined}
                      />
                    </div>
                  )}
                </form>
              )
            })}
          </div>
          {mediaError && <p role="alert" className="text-sm text-destructive">{mediaError}</p>}
          {mediaNotice && <p role="status" className="text-sm text-muted-foreground">{mediaNotice}</p>}
        </div>
      )}

      <form ref={detailsForm} className="grid gap-4" onSubmit={save}>
        <fieldset className="grid min-w-0 gap-4" disabled={busy}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">Título<Input name="title" maxLength={255} defaultValue={book.title} required /></label>
            <label className="grid gap-1 text-sm">Subtítulo<Input name="subtitle" maxLength={255} defaultValue={book.subtitle ?? ''} /></label>
            <label className="grid gap-1 text-sm">Editora<Input name="publisher" maxLength={255} defaultValue={book.publisher} required /></label>
            <label className="grid gap-1 text-sm">ISBN<Input name="isbn" maxLength={20} defaultValue={book.isbn ?? ''} /></label>
            <label className="grid gap-1 text-sm">Idioma<Input name="language" maxLength={10} defaultValue={book.language} required /></label>
            <label className="grid gap-1 text-sm">Número de páginas<Input type="number" min={1} max={2147483647} name="pageCount" defaultValue={book.pageCount || ''} required /></label>
            <label className="grid gap-1 text-sm">Ano de publicação<Input type="number" min={1} max={32767} name="publicationYear" defaultValue={book.publicationYear || ''} required /></label>
            <label className="grid gap-1 text-sm">Preço (R$)<Input type="number" name="price" min={0} max={999999.99} step="0.01" defaultValue={book.price} required /></label>
            <label className="grid gap-1 text-sm">Preço promocional (R$)<Input type="number" name="promoPrice" min={0} max={999999.99} step="0.01" defaultValue={book.promoPrice ?? ''} /></label>
            <label className="grid gap-1 text-sm">
              Status
              <select name="status" aria-label="Status do livro" defaultValue={book.status}>
                <option value="draft">Rascunho</option>
                <option value="published" disabled={!book.id || Boolean(book.accessBlockReason)}>Publicado</option>
                <option value="unavailable" disabled={!book.id}>Indisponível</option>
              </select>
            </label>
          </div>
          {!canPublish && <p className="text-sm text-muted-foreground">Salve o livro e envie a capa e o e-book para publicar.</p>}
          <label className="grid gap-1 text-sm">
            Sinopse
            <textarea name="synopsis" rows={3} defaultValue={book.synopsis} required />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <Relations label="Autores" endpoint="/catalog/authors" linked={[...(book.authors ?? []), ...suggestedAuthors]} ids={authorIds} onChange={setAuthorIds} />
            <Relations label="Categorias" endpoint="/catalog/categories" linked={book.categories ?? []} ids={categoryIds} onChange={setCategoryIds} />
          </div>
        </fieldset>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}>{action === 'save' ? 'Salvando…' : 'Salvar livro'}</Button>
          <Button type="button" variant="ghost" onClick={close} disabled={busy}>Fechar formulário</Button>
          {book.id > 0 && <Button type="button" variant="destructive" disabled={busy} onClick={removeBook}>{action === 'delete' ? 'Excluindo…' : 'Excluir livro'}</Button>}
        </div>
      </form>
    </section>
  )
}
