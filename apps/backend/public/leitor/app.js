const $ = (selector) => document.querySelector(selector)
const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]
  )
const money = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
const state = {
  token: null,
  version: 0,
  busy: false,
  section: 'catalog',
  page: 1,
  lastPage: 1,
  search: '',
  book: null,
  annotations: [],
  annotationPage: 1,
  annotationLastPage: 1,
  reviewPage: 1,
  reviewLastPage: 1,
  reader: null,
}
const statuses = {
  pending: 'Pendente',
  paid: 'Pago',
  refused: 'Recusado',
  cancelled: 'Cancelado',
  refunded: 'Reembolsado',
}

function notice(text = '', error = false) {
  $('#notice').textContent = text
  $('#notice').hidden = !text
  $('#notice').classList.toggle('error', error)
}

function resetSession() {
  disposeReading()
  state.token = null
  state.version++
  state.book = null
  state.annotations = []
  $('#workspace').hidden = true
  $('#login-view').hidden = false
  $('#book-detail').innerHTML = ''
  $('#records').innerHTML = ''
  $('#greeting').textContent = ''
  $('#login-form').reset()
  $('#signup-form').reset()
}

async function api(path, { method = 'GET', body } = {}) {
  const version = state.version
  const token = state.token
  let response
  try {
    response = await fetch(`/api/v1/${path}`, {
      method,
      redirect: 'error',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
  } catch {
    throw new Error('Não foi possível acessar a API. Confira a conexão e tente novamente.')
  }
  const payload = response.status === 204 ? null : await response.json().catch(() => null)
  if (version !== state.version) throw new Error('A sessão mudou. Tente novamente.')
  if (!response.ok) {
    if (response.status === 401 && token) resetSession()
    const details = payload?.errors
      ?.map((item) => `${item.field || 'Dados'}: ${item.message}`)
      .join(' · ')
    const error = new Error(
      details || payload?.message || `Não foi possível concluir (HTTP ${response.status}).`
    )
    error.status = response.status
    throw error
  }
  return payload
}

function updatePager() {
  $('#previous').disabled = state.busy || state.page <= 1
  $('#next').disabled = state.busy || state.page >= state.lastPage
  $('#page-label').textContent = `Página ${state.page} de ${state.lastPage}`
}

async function run(action) {
  if (state.busy) return
  state.busy = true
  notice()
  $('#workspace').setAttribute('aria-busy', 'true')
  document.querySelectorAll('button').forEach((button) => {
    button.disabled = true
  })
  try {
    await action()
  } catch (error) {
    notice(error.message, true)
  } finally {
    state.busy = false
    $('#workspace').setAttribute('aria-busy', 'false')
    document.querySelectorAll('button').forEach((button) => {
      button.disabled = false
    })
    updatePager()
    readerControls()
  }
}

function safeImage(url) {
  try {
    const parsed = new URL(url, location.origin)
    return ['http:', 'https:'].includes(parsed.protocol) ? escapeHtml(parsed.href) : ''
  } catch {
    return ''
  }
}

function bookCard(book, library = false) {
  const image = book.coverUrl ? safeImage(book.coverUrl) : ''
  return `<article>${image ? `<img class="cover" src="${image}" alt="" loading="lazy" />` : '<div class="cover" aria-hidden="true"></div>'}
    <h2>${escapeHtml(book.title)}</h2><p class="muted">${escapeHtml(book.subtitle || book.publisher)}</p>
    <p>${library ? 'Na sua biblioteca' : money(book.promoPrice ?? book.price)}</p><small>Média: ${book.averageRating === null ? 'sem avaliações' : escapeHtml(book.averageRating) + ' / 5'}</small>
    <button type="button" data-action="book" data-id="${book.id}">${library ? 'Abrir livro' : 'Ver detalhes'}</button></article>`
}

async function loadList({
  section = state.section,
  page = state.page,
  search = state.search,
} = {}) {
  const path =
    section === 'catalog' ? 'catalog/books' : section === 'library' ? 'library' : 'orders'
  const query = new URLSearchParams({ page, perPage: 12 })
  if (section === 'catalog' && search) query.set('search', search)
  const result = await api(`${path}?${query}`)
  state.section = section
  state.page = page
  state.search = search
  state.lastPage = Math.max(1, result.metadata?.lastPage ?? 1)
  $('#book-detail').hidden = true
  $('#listing').hidden = false
  state.book = null
  $('#section-title').textContent = {
    catalog: 'Catálogo',
    library: 'Minha biblioteca',
    orders: 'Meus pedidos',
  }[state.section]
  $('#search-form').hidden = state.section !== 'catalog'
  document.querySelectorAll('[data-section]').forEach((button) => {
    if (button.dataset.section === state.section) button.setAttribute('aria-current', 'page')
    else button.removeAttribute('aria-current')
  })
  $('#records').innerHTML = result.data.length
    ? result.data
        .map((row) => {
          if (state.section !== 'orders')
            return bookCard(
              state.section === 'library' ? row.book : row,
              state.section === 'library'
            )
          return `<article><h2>Pedido ${escapeHtml(row.orderNumber)}</h2><p>${escapeHtml(statuses[row.status] || row.status)} · ${money(row.totalAmount)}</p>
      <p>Livros: ${row.items.map((item) => `#${item.bookId} (${money(item.unitPrice)})`).join(', ')}</p>
      <small>${escapeHtml(row.paymentMethod)} · ${escapeHtml(row.createdAt)}</small>
      ${row.status === 'pending' ? `<div class="actions"><button data-action="approve" data-id="${row.id}">Simular aprovação</button><button class="secondary" data-action="refuse" data-id="${row.id}">Simular recusa</button><button class="secondary" data-action="cancel" data-id="${row.id}">Cancelar pedido</button></div>` : ''}</article>`
        })
        .join('')
    : '<p>Nenhum registro encontrado.</p>'
  updatePager()
}

function annotationForm() {
  return `<form id="annotation-form"><h2 id="annotation-title">Nova marcação</h2><input name="id" type="hidden" />
    <label>Tipo<select name="type"><option value="bookmark">Marcador</option><option value="highlight">Destaque</option></select></label>
    <label>Posição inicial<input name="startPosition" maxlength="2048" required placeholder="Ex.: página 12" /></label>
    <div id="highlight-fields" hidden><label>Posição final<input name="endPosition" maxlength="2048" /></label><label>Texto destacado<textarea name="highlightedText" maxlength="10000"></textarea></label></div>
    <label>Nota (opcional)<textarea name="note" maxlength="2000"></textarea></label><label>Cor<input name="color" type="color" value="#f4d35e" required /></label>
    <div class="actions"><button>Salvar marcação</button><button type="button" class="secondary" data-action="reset-annotation">Limpar formulário</button></div></form>`
}

function highlightFields() {
  const highlight = $('#annotation-form').elements.type.value === 'highlight'
  $('#highlight-fields').hidden = !highlight
  $('#annotation-form').elements.endPosition.required = highlight
  $('#annotation-form').elements.highlightedText.required = highlight
}

async function loadAnnotations(page = 1) {
  const result = await api(`library/${state.book.id}/annotations?page=${page}&perPage=10`)
  state.annotations = result.data
  state.annotationPage = page
  state.annotationLastPage = result.metadata?.lastPage ?? 1
  $('#annotations').innerHTML = result.data.length
    ? result.data
        .map(
          (
            item
          ) => `<article><h3>${item.type === 'highlight' ? 'Destaque' : 'Marcador'} #${item.id}</h3>
    <p>Posição: ${escapeHtml(item.startPosition)}${item.endPosition ? ' até ' + escapeHtml(item.endPosition) : ''} · Cor: ${escapeHtml(item.color)}</p>
    <p class="text">${escapeHtml(item.highlightedText)}</p><p class="text">${escapeHtml(item.note)}</p><div class="actions"><button data-action="edit-annotation" data-id="${item.id}">Editar</button><button class="danger" data-action="delete-annotation" data-id="${item.id}">Excluir</button></div></article>`
        )
        .join('')
    : '<p>Nenhuma marcação salva.</p>'
  $('#annotation-pagination').innerHTML =
    `<span>Página ${page} de ${Math.max(1, state.annotationLastPage)}</span>${page > 1 ? '<button data-action="annotations-previous">Anterior</button>' : ''}${page < state.annotationLastPage ? '<button data-action="annotations-next">Próxima</button>' : ''}`
}

async function loadPublicReviews(page = 1) {
  try {
    const result = await api(`catalog/books/${state.book.id}/reviews?page=${page}&perPage=10`)
    state.reviewPage = page
    state.reviewLastPage = result.metadata?.lastPage ?? 1
    $('#public-reviews').innerHTML = result.data.length
      ? result.data
          .map(
            (item) =>
              `<article><strong>${escapeHtml(item.rating)} / 5</strong><p class="text">${escapeHtml(item.comment || 'Sem comentário.')}</p></article>`
          )
          .join('')
      : '<p>Ainda não há avaliações públicas.</p>'
    $('#review-pagination').innerHTML =
      `<span>Página ${page} de ${Math.max(1, state.reviewLastPage)}</span>${page > 1 ? '<button data-action="reviews-previous">Anterior</button>' : ''}${page < state.reviewLastPage ? '<button data-action="reviews-next">Próxima</button>' : ''}`
  } catch (error) {
    if (error.status !== 404) throw error
    $('#public-reviews').textContent =
      'As avaliações públicas não estão disponíveis para este livro.'
    $('#review-pagination').innerHTML = ''
  }
}

async function loadBook(id) {
  const library = state.section === 'library'
  const result = await api(library ? `library/${id}` : `catalog/books/${id}`)
  const book = library ? result.data.book : result.data
  let progress = null
  let review = null
  if (library) {
    progress = (await api(`library/${id}/progress`)).data
    review = (await api(`library/${id}/review`)).data
  }
  state.book = book
  $('#book-detail').innerHTML =
    `<button type="button" data-action="back" class="secondary">← Voltar</button><h1>${escapeHtml(book.title)}</h1>
    <p class="text">${escapeHtml(book.synopsis)}</p><p>${book.pageCount} páginas · ${escapeHtml(book.language)} · <span id="book-format">${escapeHtml(book.format?.toUpperCase())}</span></p><p>Média: ${book.averageRating === null ? 'sem avaliações' : escapeHtml(book.averageRating) + ' / 5'}</p>
    ${
      library
        ? `<div class="actions"><button type="button" data-action="read">Ler ${escapeHtml(book.format?.toUpperCase())} na página</button><button type="button" data-action="download">Baixar ${escapeHtml(book.format?.toUpperCase())}</button></div><p class="muted">A leitura retoma a posição salva e atualiza o progresso automaticamente.</p>
    <div class="columns"><div><form id="progress-form"><h2>Progresso de leitura</h2><label>Posição atual<input name="position" maxlength="2048" value="${escapeHtml(progress?.position)}" required /></label><label>Percentual (0 a 100)<input name="percentage" type="number" min="0" max="100" step="0.01" value="${escapeHtml(progress?.percentage ?? 0)}" required /></label><label>Dispositivo<input name="lastDevice" maxlength="50" value="${escapeHtml(progress?.lastDevice || 'web')}" required /></label><button>Salvar progresso</button></form>
    <form id="review-form" data-existing="${Boolean(review)}"><h2>Minha avaliação</h2>${review?.moderationStatus === 'hidden' ? '<p>Esta avaliação está oculta pela moderação. Editar não a torna pública.</p>' : ''}<label>Nota (1 a 5)<input name="rating" type="number" min="1" max="5" step="1" value="${escapeHtml(review?.rating ?? 5)}" required /></label><label>Comentário (opcional)<textarea name="comment" maxlength="1000">${escapeHtml(review?.comment)}</textarea></label><div class="actions"><button>Salvar avaliação</button>${review ? '<button type="button" class="danger" data-action="delete-review">Excluir avaliação</button>' : ''}</div></form></div>
    <div>${annotationForm()}<h2>Minhas marcações</h2><div id="annotations" class="stack"></div><div id="annotation-pagination" class="actions"></div></div></div>`
        : `<form id="purchase-form"><h2>${money(book.promoPrice ?? book.price)}</h2><label>Forma de pagamento<select name="paymentMethod"><option value="pix">Pix</option><option value="card">Cartão (simulado)</option></select></label><button>Criar pedido deste livro</button><small>Depois, aprove ou recuse o pagamento em Meus pedidos. Não há cobrança real.</small></form>`
    }
    <h2>Avaliações públicas</h2><div id="public-reviews" class="stack"></div><div id="review-pagination" class="actions"></div>`
  $('#listing').hidden = true
  $('#book-detail').hidden = false
  if (library) {
    highlightFields()
    await loadAnnotations()
  }
  await loadPublicReviews()
  $('#book-detail').focus()
}

async function fetchBookFile() {
  const book = state.book
  const version = state.version
  const signed = await api(`library/${book.id}/access`, { method: 'POST' })
  const url = new URL(signed.data.url, location.origin)
  if (url.origin !== location.origin || url.pathname !== `/api/v1/library/${book.id}/file`)
    throw new Error('A API retornou um endereço de download inesperado.')
  const response = await fetch(url.href, {
    headers: { Authorization: `Bearer ${state.token}` },
    redirect: 'error',
    cache: 'no-store',
  })
  if (response.status === 401 && version === state.version) resetSession()
  if (!response.ok) throw new Error(`Não foi possível baixar o livro (HTTP ${response.status}).`)
  const blob = await response.blob()
  if (version !== state.version) throw new Error('A sessão mudou. Tente novamente.')
  const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  const format = { 'application/pdf': 'pdf', 'application/epub+zip': 'epub' }[type]
  if (!format) throw new Error('A API devolveu um formato de e-book inesperado.')
  const header = new Uint8Array(await blob.slice(0, 58).arrayBuffer())
  const signature = new TextDecoder().decode(header)
  if (
    format === 'pdf'
      ? !signature.startsWith('%PDF-')
      : !(
          header[0] === 0x50 &&
          header[1] === 0x4b &&
          signature.slice(30) === 'mimetypeapplication/epub+zip'
        )
  )
    throw new Error('O conteúdo recebido não corresponde ao formato informado pela API.')
  book.format = format
  $('#book-format').textContent = format.toUpperCase()
  $('[data-action="download"]').textContent = `Baixar ${format.toUpperCase()}`
  $('[data-action="read"]').textContent = `Ler ${format.toUpperCase()} na página`
  return { blob, format, bookId: book.id, version }
}

async function downloadBook() {
  const { blob, format, bookId, version } = await fetchBookFile()
  if (version !== state.version) throw new Error('A sessão mudou. Tente novamente.')
  const objectUrl = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = `livro-${bookId}.${format}`
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60000)
  notice(`Download de um arquivo ${format.toUpperCase()} iniciado.`)
}

function readingMessage(text, error = false) {
  $('#reading-error').hidden = !error
  $(error ? '#reading-error' : '#reading-status').textContent = text
}

function readerControls() {
  const session = state.reader
  $('#reading-previous').disabled = state.busy || !session?.engine || session.location?.atStart
  $('#reading-next').disabled = state.busy || !session?.engine || session.location?.atEnd
}

async function toggleReadingFullscreen() {
  const dialog = $('#reading-dialog')
  if (!dialog.open) return
  // A Fullscreen API rejeita <dialog>; o conteúdo é um alvo permitido.
  const content = $('#reading-content')

  try {
    if (document.fullscreenElement === content) await document.exitFullscreen()
    else if (!content.requestFullscreen || document.fullscreenEnabled === false)
      readingMessage('Tela cheia indisponível neste contexto de navegação.', true)
    else await content.requestFullscreen()
  } catch {
    readingMessage('Não foi possível abrir a tela cheia. Tente novamente.', true)
  }
}

function updateFullscreenButton() {
  const active = document.fullscreenElement === $('#reading-content')
  const button = $('#reading-fullscreen')
  button.textContent = active ? 'Sair da tela cheia' : 'Tela cheia'
  button.setAttribute('aria-pressed', String(active))
  const session = state.reader
  void Promise.resolve()
    .then(() => {
      if (session && session === state.reader) return session.engine?.resize?.()
    })
    .catch(() => {
      if (session && session === state.reader)
        readingMessage('Não foi possível ajustar o livro à tela.', true)
    })
}

function disposeReading() {
  const session = state.reader
  state.reader = null
  if (session) {
    clearTimeout(session.debounce)
    clearInterval(session.interval)
    if (session.engine) session.engine.destroy()
    else session.controller?.abort()
  }
  if (document.fullscreenElement === $('#reading-content'))
    void document.exitFullscreen().catch(() => {})
  if ($('#reading-dialog').open) $('#reading-dialog').close()
  $('#epub-viewer').innerHTML = ''
  $('#pdf-canvas').width = 0
  $('#pdf-canvas').height = 0
  $('#reading-chapter').innerHTML = ''
}

async function saveReading(session = state.reader) {
  if (!session?.location || session.version !== state.version || session !== state.reader) return
  if (session.saving) {
    await session.saving
    return saveReading(session)
  }
  if (session.savedRevision === session.revision) return
  const revision = session.revision
  const location = session.location
  session.saving = api(`library/${session.bookId}/progress`, {
    method: 'PUT',
    body: {
      position: location.position,
      percentage: location.percentage,
      lastDevice: 'web',
      ...(location.capturedAt ? { capturedAt: location.capturedAt } : {}),
    },
  })
    .then(() => {
      session.savedRevision = revision
      if (session === state.reader) readingMessage('Progresso salvo.')
    })
    .catch((error) => {
      if (session === state.reader) {
        readingMessage(`Não foi possível salvar o progresso: ${error.message}`, true)
        if ([401, 403, 404].includes(error.status)) {
          disposeReading()
          notice(error.message, true)
        }
      }
      throw error
    })
    .finally(() => {
      session.saving = null
    })
  return session.saving
}

function readerLocation(session, location) {
  if (session !== state.reader || session.version !== state.version) return
  session.lastCaptured = Math.max(Date.now() + session.clockOffset, (session.lastCaptured || 0) + 1)
  location.capturedAt = new Date(session.lastCaptured).toISOString()
  session.location = location
  session.revision++
  $('#reading-position').textContent = location.label
  const form = $('#progress-form')
  if (form) {
    form.elements.position.value = location.position
    form.elements.percentage.value = location.percentage
    form.elements.lastDevice.value = 'web'
  }
  if (location.page) {
    $('#reading-page').value = location.page
    $('#reading-page').max = location.total
  }
  readingMessage('Salvando progresso…')
  clearTimeout(session.debounce)
  session.debounce = setTimeout(() => {
    void saveReading(session).catch(() => {})
  }, 800)
  readerControls()
}

async function closeReading() {
  if (!state.reader) return disposeReading()
  if (state.reader.opening) return disposeReading()
  const session = state.reader
  do {
    await saveReading(session)
  } while (session === state.reader && session.savedRevision !== session.revision)
  if (session === state.reader) disposeReading()
}

async function readBook() {
  const book = state.book
  const version = state.version
  const { data } = await api(`library/${book.id}/access`, { method: 'POST' })
  const url = new URL(data.url, location.origin)
  if (
    url.origin !== location.origin ||
    url.pathname !== `/api/v1/library/${book.id}/file` ||
    !['pdf', 'epub'].includes(data.format)
  )
    throw new Error('A API retornou uma abertura de leitura inesperada.')
  disposeReading()
  const session = {
    bookId: book.id,
    version,
    engine: null,
    location: null,
    revision: 0,
    savedRevision: 0,
    saving: null,
    opening: true,
    controller: new AbortController(),
    clockOffset: data.serverTime ? Date.parse(data.serverTime) - Date.now() : 0,
  }
  state.reader = session
  $('#reading-title').textContent = `${book.title} · ${data.format.toUpperCase()}`
  $('#pdf-viewer').hidden = data.format !== 'pdf'
  $('#epub-viewer').hidden = data.format !== 'epub'
  $('#reading-page-form').hidden = data.format !== 'pdf'
  $('#reading-chapter-label').hidden = data.format !== 'epub'
  $('#reading-position').textContent = ''
  readingMessage('Abrindo pela URL assinada e retomando a leitura…')
  $('#reading-dialog').showModal()
  $('#close-reading').disabled = false
  try {
    const pendingEngine = globalThis.OrelhaReader.open({
      format: data.format,
      url: url.href,
      headers: { Authorization: `Bearer ${state.token}` },
      position: data.progress?.position,
      signal: session.controller.signal,
      host: data.format === 'pdf' ? $('#pdf-viewer') : $('#epub-viewer'),
      canvas: $('#pdf-canvas'),
      onLocation: (location) => readerLocation(session, location),
      onWarning: (text) => readingMessage(text, true),
    })
    let engineDisposed = false
    const discard = (engine) => {
      if (!engineDisposed) {
        engineDisposed = true
        engine.destroy()
      }
    }
    void pendingEngine
      .then((engine) => {
        if (session !== state.reader) discard(engine)
      })
      .catch(() => {})
    const cancelled = new Promise((_, reject) => {
      session.controller.signal.addEventListener(
        'abort',
        () => reject(new Error('Abertura cancelada.')),
        { once: true }
      )
    })
    const engine = await Promise.race([pendingEngine, cancelled])
    if (session !== state.reader || version !== state.version) {
      discard(engine)
      return
    }
    session.engine = { ...engine, destroy: () => discard(engine) }
    session.opening = false
    $('#reading-chapter').innerHTML = engine.chapters
      .map(
        (chapter) =>
          `<option value="${escapeHtml(chapter.value)}">${escapeHtml(chapter.title)}</option>`
      )
      .join('')
    session.interval = setInterval(() => {
      void saveReading(session).catch(() => {})
    }, 10000)
  } catch (error) {
    if (session !== state.reader) return
    disposeReading()
    throw new Error(`Não foi possível abrir a leitura: ${error.message}`)
  }
}

$('#close-reading').addEventListener('click', () =>
  state.reader?.opening ? disposeReading() : run(closeReading)
)
$('#reading-fullscreen').addEventListener('click', () => void toggleReadingFullscreen())
document.addEventListener('fullscreenchange', updateFullscreenButton)
$('#reading-dialog').addEventListener('cancel', (event) => {
  event.preventDefault()
  if (document.fullscreenElement === $('#reading-content')) {
    void toggleReadingFullscreen()
    return
  }
  if (state.reader?.opening) disposeReading()
  else void run(closeReading)
})
$('#reading-previous').addEventListener('click', () => run(() => state.reader?.engine.previous()))
$('#reading-next').addEventListener('click', () => run(() => state.reader?.engine.next()))
$('#reading-chapter').addEventListener('change', (event) =>
  run(() => state.reader?.engine.go(event.target.value))
)
globalThis.addEventListener?.('pagehide', () => {
  const session = state.reader
  if (!session?.location || !state.token) return
  void fetch(`/api/v1/library/${session.bookId}/progress`, {
    method: 'PUT',
    keepalive: true,
    headers: { 'Authorization': `Bearer ${state.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      position: session.location.position,
      percentage: session.location.percentage,
      lastDevice: 'web',
      capturedAt: session.location.capturedAt,
    }),
  }).catch(() => {})
})

async function signIn(form, signup) {
  const body = Object.fromEntries(new FormData(form))
  const result = await api(signup ? 'auth/signup' : 'auth/login', { method: 'POST', body })
  state.token = result.data.token
  state.version++
  let user
  try {
    user = (await api('account/profile')).data
    if (user.role !== 'reader') {
      await api('account/logout', { method: 'POST' })
      throw new Error('Entre com uma conta de leitor. Contas de gestão usam o painel de gestão.')
    }
  } catch (error) {
    resetSession()
    throw error
  }
  form.reset()
  $('#greeting').textContent = `Olá, ${user.fullName || user.email}`
  $('#login-view').hidden = true
  $('#workspace').hidden = false
  state.section = 'catalog'
  state.page = 1
  state.search = ''
  $('#search-form').reset()
  await loadList()
}

document.addEventListener('submit', (event) => {
  event.preventDefault()
  const form = event.target
  const formId = form.getAttribute('id')
  const capturedAt = new Date(Date.now() + (state.reader?.clockOffset ?? 0)).toISOString()
  run(async () => {
    const data = Object.fromEntries(new FormData(form))
    if (formId === 'login-form' || formId === 'signup-form')
      return signIn(form, formId === 'signup-form')
    if (formId === 'search-form') {
      return loadList({ search: data.search.trim(), page: 1 })
    }
    if (formId === 'reading-page-form') return state.reader?.engine.go(Number(data.page))
    const id = state.book.id
    if (formId === 'purchase-form') {
      await api('orders', {
        method: 'POST',
        body: { bookIds: [id], paymentMethod: data.paymentMethod },
      })
      await loadList({ section: 'orders', page: 1 })
      notice('Pedido criado. Simule o pagamento abaixo.')
      return
    }
    if (formId === 'progress-form')
      await api(`library/${id}/progress`, {
        method: 'PUT',
        body: {
          position: data.position,
          percentage: Number(data.percentage),
          lastDevice: data.lastDevice,
        },
      })
    if (formId === 'review-form')
      await api(`library/${id}/review`, {
        method: form.dataset.existing === 'true' ? 'PATCH' : 'POST',
        body: { rating: Number(data.rating), comment: data.comment.trim() || null },
      })
    if (formId === 'annotation-form')
      await api(`library/${id}/annotations${data.id ? '/' + data.id : ''}`, {
        method: data.id ? 'PATCH' : 'POST',
        body: {
          type: data.type,
          startPosition: data.startPosition,
          color: data.color,
          note: data.note.trim() || null,
          endPosition: data.type === 'highlight' ? data.endPosition : null,
          highlightedText: data.type === 'highlight' ? data.highlightedText : null,
          ...(data.id && { capturedAt }),
        },
      })
    await loadBook(id)
    notice('Dados salvos.')
  })
})

document.addEventListener('change', (event) => {
  if (event.target.closest('#annotation-form') && event.target.name === 'type') highlightFields()
})

document.addEventListener('click', (event) => {
  const button = event.target.closest('button')
  if (
    !button ||
    (button.type === 'submit' && !button.dataset.action && !button.dataset.section && !button.id)
  )
    return
  if (
    button.dataset.action ||
    button.dataset.section ||
    ['logout', 'previous', 'next'].includes(button.id)
  ) {
    event.preventDefault()
    run(async () => {
      if (button.id === 'logout') {
        try {
          await api('account/logout', { method: 'POST' })
        } finally {
          resetSession()
        }
        notice('Você saiu da conta.')
        return
      }
      if (button.dataset.section) {
        return loadList({ section: button.dataset.section, page: 1 })
      }
      if (button.id === 'previous' || button.id === 'next') {
        return loadList({ page: state.page + (button.id === 'next' ? 1 : -1) })
      }
      const { action, id } = button.dataset
      if (action === 'book') return loadBook(Number(id))
      if (action === 'back') return loadList()
      if (action === 'download') return downloadBook()
      if (action === 'read') return readBook()
      if (['approve', 'refuse', 'cancel'].includes(action)) {
        await api(`orders/${id}/${action === 'cancel' ? 'cancel' : 'simulate-payment'}`, {
          method: 'POST',
          ...(action === 'cancel'
            ? {}
            : { body: { outcome: action === 'approve' ? 'approved' : 'refused' } }),
        })
        await loadList()
        notice(
          action === 'approve'
            ? 'Pagamento aprovado. O livro está na Minha biblioteca.'
            : 'Pedido atualizado.'
        )
        return
      }
      if (action === 'edit-annotation') {
        const item = state.annotations.find((row) => row.id === Number(id))
        if (!item) throw new Error('Marcação não encontrada. Atualize a página.')
        const form = $('#annotation-form')
        for (const key of [
          'id',
          'type',
          'startPosition',
          'endPosition',
          'highlightedText',
          'note',
          'color',
        ])
          form.elements[key].value = item[key] ?? ''
        $('#annotation-title').textContent = `Editar marcação #${item.id}`
        highlightFields()
        form.elements.startPosition.focus()
        return
      }
      if (action === 'reset-annotation') {
        $('#annotation-form').reset()
        $('#annotation-form').elements.id.value = ''
        $('#annotation-title').textContent = 'Nova marcação'
        highlightFields()
        return
      }
      if (action === 'delete-annotation' || action === 'delete-review') {
        if (!confirm('Excluir este registro definitivamente?')) return
        await api(
          `library/${state.book.id}/${action === 'delete-review' ? 'review' : 'annotations/' + id}`,
          { method: 'DELETE' }
        )
        await loadBook(state.book.id)
        notice('Registro excluído.')
        return
      }
      if (action === 'annotations-next' || action === 'annotations-previous')
        return loadAnnotations(state.annotationPage + (action.endsWith('next') ? 1 : -1))
      if (action === 'reviews-next' || action === 'reviews-previous')
        return loadPublicReviews(state.reviewPage + (action.endsWith('next') ? 1 : -1))
    })
  }
})
