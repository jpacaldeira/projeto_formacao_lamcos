const $ = (selector) => document.querySelector(selector)
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]
  )
const definitions = {
  books: {
    title: 'Livros',
    singular: 'livro',
    description: 'Organize os títulos que fazem parte da sua livraria.',
    search: 'Buscar por título, subtítulo ou ISBN',
    note: 'Cadastre o livro como rascunho e use Arquivos para enviar capa e e-book. Para publicar, vincule também ao menos um autor e uma categoria.',
  },
  authors: {
    title: 'Autores',
    singular: 'autor',
    description: 'As pessoas por trás de cada história.',
    search: 'Buscar por nome',
    note: 'Autores vinculados a livros não podem ser excluídos. A foto do autor pode ser gerenciada pela API; este painel cuida dos dados cadastrais.',
  },
  categories: {
    title: 'Categorias',
    singular: 'categoria',
    description: 'Uma organização simples para encontrar boas leituras.',
    search: 'Buscar por nome ou slug',
    note: 'As categorias aceitam dois níveis. Categorias com subcategorias ou livros vinculados não podem ser excluídas.',
  },
  reviews: {
    title: 'Moderação',
    singular: 'avaliação',
    description: 'Revise as avaliações dos leitores e sua visibilidade no catálogo.',
    search: '',
    note: 'Ocultar exige motivo. Restaurar torna a avaliação pública novamente. As duas ações são auditadas e atualizam a média do livro.',
  },
}
const statuses = { draft: 'Rascunho', published: 'Publicado', unavailable: 'Indisponível' }
const state = {
  ebookLimit: undefined,
  token: null,
  role: null,
  section: 'books',
  page: 1,
  search: '',
  records: [],
  metadata: {},
  request: 0,
  editing: null,
  deleting: null,
  busy: false,
  media: null,
  moderating: null,
  reviewBook: '',
  reviewStatus: '',
}

function sectionsFor(role) {
  return role === 'admin'
    ? ['books', 'authors', 'categories', 'reviews']
    : role === 'editor'
      ? ['books', 'authors', 'categories']
      : role === 'support'
        ? ['reviews']
        : []
}

function message(selector, text = '') {
  const element = $(selector)
  element.textContent = text
  element.hidden = !text
}

function resetSession() {
  state.token = null
  state.role = null
  state.request++
  state.records = []
  state.moderating = null
  $('#list-region').innerHTML = ''
  $('#moderation-comment').textContent = ''
  $('#moderation-summary').textContent = ''
  $('#moderation-reason').value = ''
  $('#workspace').hidden = true
  $('#login-view').hidden = false
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close()
  $('#login-form').elements.password.value = ''
}

async function api(path, { method = 'GET', body } = {}) {
  const requestToken = state.token
  const multipart = typeof FormData !== 'undefined' && body instanceof FormData
  let response
  try {
    response = await fetch(`/api/v1/${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(requestToken ? { Authorization: `Bearer ${requestToken}` } : {}),
        ...(body && !multipart ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: multipart ? body : JSON.stringify(body) } : {}),
    })
  } catch {
    throw new Error(
      'Não foi possível acessar a API. Confira se o servidor está em execução e tente novamente.'
    )
  }
  const payload = response.status === 204 ? null : await response.json().catch(() => null)
  if (requestToken && state.token !== requestToken)
    throw new Error('A sessão mudou. Entre novamente.')
  if (!response.ok) {
    if (response.status === 401 && requestToken && state.token === requestToken) {
      resetSession()
      message('#login-error', 'Sua sessão expirou. Entre novamente.')
    }
    const details = payload?.errors
      ?.map((error) => `${error.field ? `${error.field}: ` : ''}${error.message}`)
      .join(' · ')
    const missing = payload?.fields
      ?.filter((field) => field.rule === 'requiredForPublication')
      .map(
        (field) =>
          ({
            cover: 'capa',
            ebook: 'arquivo do livro',
            format: 'formato',
            authorIds: 'autor',
            categoryIds: 'categoria',
          })[field.field] ?? field.field
      )
    const explanation =
      response.status === 401
        ? 'E-mail ou senha inválidos.'
        : response.status === 403
          ? 'Seu perfil não pode realizar esta operação.'
          : `Não foi possível concluir a operação (HTTP ${response.status}).`
    throw new Error(
      (details || payload?.message || explanation) +
        (missing?.length ? ` Faltam: ${missing.join(', ')}.` : '')
    )
  }
  return payload
}

function setSection(section) {
  if (state.busy || !sectionsFor(state.role).includes(section)) return
  state.section = section
  state.page = 1
  state.search = ''
  $('#search').value = ''
  const definition = definitions[section]
  $('#section-title').textContent = definition.title
  $('#breadcrumb').textContent = definition.title
  $('#section-description').textContent = definition.description
  $('#section-note').textContent = definition.note
  $('#search').placeholder = definition.search
  $('#create').textContent =
    `+ ${section === 'categories' ? 'Nova' : 'Novo'} ${definition.singular}`
  $('#create').hidden = section === 'reviews'
  $('#search-form').hidden = section === 'reviews'
  $('#moderation-filters').hidden = section !== 'reviews'
  document.querySelectorAll('[data-section]').forEach((button) => {
    if (button.dataset.section === section) button.setAttribute('aria-current', 'page')
    else button.removeAttribute('aria-current')
  })
  message('#notice')
  loadList()
}

function rowContent(record) {
  if (state.section === 'reviews')
    return `<td><strong>Avaliação #${record.id}</strong><small>Livro #${record.bookId} · Leitor #${record.userId}</small></td><td>${record.rating} / 5<p class="review-text">${escapeHtml(record.comment || 'Sem comentário.')}</p></td><td><span class="badge ${record.moderationStatus === 'hidden' ? 'hidden-review' : 'published'}">${record.moderationStatus === 'hidden' ? 'Oculta' : 'Visível'}</span><p class="review-text">${escapeHtml(record.hiddenReason)}</p></td>`
  if (state.section === 'books')
    return `<td><div class="book-summary">${record.coverUrl ? `<img class="cover-thumb" src="${escapeHtml(record.coverUrl)}" alt="" loading="lazy" />` : '<span class="cover-placeholder" aria-hidden="true">▤</span>'}<div><strong>${escapeHtml(record.title)}</strong><small>${escapeHtml(record.subtitle || record.publisher)}</small><small>${record.hasEbook ? `E-book · ${escapeHtml(record.format?.toUpperCase())}` : 'Sem e-book'}</small></div></div></td><td>${escapeHtml(record.isbn || '—')}</td><td>${money.format(record.price)}${record.promoPrice !== null ? `<small>Promoção: ${money.format(record.promoPrice)}</small>` : ''}</td><td><span class="badge ${escapeHtml(record.status)}">${escapeHtml(statuses[record.status] ?? record.status)}</span></td>`
  if (state.section === 'authors')
    return `<td><strong>${escapeHtml(record.name)}</strong><small>#${record.id}</small></td><td>${escapeHtml(record.nationality || '—')}</td><td>${record.birthDate ? escapeHtml(record.birthDate.split('-').reverse().join('/')) : '—'}</td>`
  return `<td><strong>${escapeHtml(record.name)}</strong><small>${escapeHtml(record.slug)}</small></td><td>${record.parentId === null ? '<span class="badge">Raiz</span>' : `Subcategoria · pai #${record.parentId}`}</td><td>${record.displayOrder}</td>`
}

function renderList() {
  const headers =
    state.section === 'books'
      ? ['Livro', 'ISBN', 'Preço', 'Status']
      : state.section === 'reviews'
        ? ['Avaliação', 'Nota e comentário', 'Situação e motivo']
        : state.section === 'authors'
          ? ['Autor', 'Nacionalidade', 'Nascimento']
          : ['Categoria', 'Hierarquia', 'Ordem']
  if (!state.records.length && state.section === 'reviews') {
    $('#list-region').innerHTML =
      '<div class="empty"><h2>Nenhuma avaliação encontrada</h2><p>Confira os filtros ou aguarde uma avaliação de leitor.</p></div>'
  } else if (!state.records.length) {
    $('#list-region').innerHTML =
      `<div class="empty"><span aria-hidden="true">▤</span><h2>${state.search ? 'Nenhum resultado encontrado' : 'Seu catálogo começa aqui'}</h2><p>${state.search ? 'Tente buscar por outro termo.' : `Use o botão acima para cadastrar ${definitions[state.section].singular === 'categoria' ? 'sua primeira categoria' : `seu primeiro ${definitions[state.section].singular}`}.`}</p></div>`
  } else {
    $('#list-region').innerHTML =
      `<div class="table-scroll"><table><thead><tr>${headers.map((header) => `<th scope="col">${header}</th>`).join('')}<th scope="col" class="actions">Ações</th></tr></thead><tbody>${state.records.map((record) => `<tr>${rowContent(record)}<td class="actions">${state.section === 'reviews' ? `<button data-moderate="hide" data-review="${record.id}">${record.moderationStatus === 'hidden' ? 'Alterar motivo' : 'Ocultar'}</button>${record.moderationStatus === 'hidden' ? `<button data-moderate="restore" data-review="${record.id}">Restaurar</button>` : ''}` : `${state.section === 'books' ? `<button data-media="${record.id}" aria-label="Arquivos de ${escapeHtml(record.title)}">Arquivos</button>` : ''}<button data-edit="${record.id}" aria-label="Editar ${escapeHtml(record.title ?? record.name)}">Editar</button><button data-delete="${record.id}" class="delete-button" aria-label="Excluir ${escapeHtml(record.title ?? record.name)}">Excluir</button>`}</td></tr>`).join('')}</tbody></table></div>`
  }
  const meta = state.metadata
  $('#page-info').textContent =
    `${meta.total ?? 0} registro(s) · Página ${state.page} de ${Math.max(1, meta.lastPage ?? 1)}`
  $('#previous').disabled = state.page <= 1
  $('#next').disabled = state.page >= (meta.lastPage ?? 1)
}

async function loadList() {
  const request = ++state.request
  message('#list-error')
  $('#list-region').setAttribute('aria-busy', 'true')
  $('#list-region').innerHTML = '<div class="empty"><p>Carregando registros…</p></div>'
  $('#previous').disabled = true
  $('#next').disabled = true
  $('#page-info').textContent = 'Carregando…'
  try {
    const params = new URLSearchParams({ page: state.page, perPage: 10 })
    if (state.section === 'reviews') {
      if (state.reviewBook) params.set('bookId', state.reviewBook)
      if (state.reviewStatus) params.set('moderationStatus', state.reviewStatus)
    } else if (state.search) params.set('search', state.search)
    const result = await api(`${state.section}?${params}`)
    if (request !== state.request) return
    state.records = result.data
    state.metadata = result.metadata
    if (!state.records.length && state.page > 1) {
      state.page--
      return loadList()
    }
    renderList()
  } catch (error) {
    if (request !== state.request) return
    message('#list-error', error.message)
    $('#list-region').innerHTML =
      '<div class="empty"><p>Não foi possível carregar os registros. Use Atualizar para tentar novamente.</p></div>'
    $('#page-info').textContent = ''
  } finally {
    if (request === state.request) $('#list-region').setAttribute('aria-busy', 'false')
  }
}

// Relacionamentos precisam incluir todas as páginas, não apenas os 10 itens visíveis.
async function allRecords(section) {
  const records = []
  let page = 1
  let lastPage = 1
  do {
    const result = await api(`${section}?perPage=100&page=${page}`)
    records.push(...result.data)
    lastPage = result.metadata.lastPage
    page++
  } while (page <= lastPage)
  return records
}

function field(
  name,
  label,
  { type = 'text', required = false, value = '', max = '', min = '', step = '', wide = false } = {}
) {
  return `<label class="${wide ? 'wide' : ''}">${label}${required ? ' *' : ''}<input name="${name}" type="${type}" value="${escapeHtml(value)}" ${required ? 'required' : ''} ${max ? `${type === 'number' ? 'max' : 'maxlength'}="${max}"` : ''} ${min !== '' ? `min="${min}"` : ''} ${step ? `step="${step}"` : ''} /></label>`
}
function textarea(name, label, value = '', required = false) {
  return `<label class="wide">${label}${required ? ' *' : ''}<textarea name="${name}" rows="3" ${required ? 'required' : ''}>${escapeHtml(value)}</textarea></label>`
}
function select(name, label, options, value = '', disabled = false) {
  return `<label>${label}<select name="${name}" ${disabled ? 'disabled' : ''}>${options.map(([id, text]) => `<option value="${escapeHtml(id)}" ${String(value ?? '') === String(id) ? 'selected' : ''}>${escapeHtml(text)}</option>`).join('')}</select></label>`
}
function checks(name, label, records, selected = []) {
  return `<fieldset><legend>${label}</legend><div class="choices">${records.length ? records.map((record) => `<label><input type="checkbox" name="${name}" value="${record.id}" ${selected.includes(record.id) ? 'checked' : ''} />${escapeHtml(record.name)}</label>`).join('') : '<p class="muted">Nenhum registro disponível. Cadastre primeiro na seção correspondente.</p>'}</div></fieldset>`
}

async function openEditor(id = null) {
  if (state.busy || !['admin', 'editor'].includes(state.role) || state.section === 'reviews') return
  state.busy = true
  $('#create').disabled = true
  message('#list-error')
  const section = state.section
  try {
    const record = id ? (await api(`${section}/${id}`)).data : {}
    let fields
    if (section === 'books') {
      const [authors, categories] = await Promise.all([
        allRecords('authors'),
        allRecords('categories'),
      ])
      fields =
        field('title', 'Título', { required: true, value: record.title, max: 255, wide: true }) +
        field('subtitle', 'Subtítulo', { value: record.subtitle, max: 255, wide: true }) +
        textarea('synopsis', 'Sinopse', record.synopsis, true) +
        field('isbn', 'ISBN', { value: record.isbn, max: 20 }) +
        field('publisher', 'Editora', { required: true, value: record.publisher, max: 255 }) +
        field('language', 'Idioma', {
          required: true,
          value: record.language ?? 'pt-BR',
          max: 10,
        }) +
        field('pageCount', 'Páginas', {
          type: 'number',
          required: true,
          value: record.pageCount,
          min: 1,
          max: 2147483647,
          step: 1,
        }) +
        field('publicationYear', 'Ano de publicação', {
          type: 'number',
          required: true,
          value: record.publicationYear,
          min: 1,
          max: 32767,
          step: 1,
        }) +
        select(
          'format',
          'Formato',
          [
            ['', 'Não definido'],
            ['epub', 'EPUB'],
            ['pdf', 'PDF'],
          ],
          record.format,
          record.hasEbook
        ) +
        field('price', 'Preço (R$)', {
          type: 'number',
          required: true,
          value: record.price,
          min: 0,
          max: 999999.99,
          step: '0.01',
        }) +
        field('promoPrice', 'Preço promocional (R$)', {
          type: 'number',
          value: record.promoPrice,
          min: 0,
          max: 999999.99,
          step: '0.01',
        }) +
        select('status', 'Status *', Object.entries(statuses), record.status ?? 'draft') +
        '<p class="footnote">Use Arquivos na lista para enviar capa/e-book após salvar. O arquivo enviado define o formato. Publicar exige ambos, autor e categoria.</p>' +
        checks('authorIds', 'Autores', authors, record.authorIds) +
        checks('categoryIds', 'Categorias', categories, record.categoryIds)
    } else if (section === 'authors') {
      fields =
        field('name', 'Nome', { required: true, value: record.name, max: 255, wide: true }) +
        field('nationality', 'Nacionalidade', { value: record.nationality, max: 100 }) +
        field('birthDate', 'Nascimento', { type: 'date', value: record.birthDate }) +
        textarea('bio', 'Biografia', record.bio)
    } else {
      const roots = (await allRecords('categories')).filter(
        (category) => category.parentId === null && category.id !== id
      )
      fields =
        field('name', 'Nome', { required: true, value: record.name, max: 255 }) +
        field('slug', 'Slug (gerado se vazio no cadastro)', { value: record.slug, max: 255 }) +
        textarea('description', 'Descrição', record.description) +
        select(
          'parentId',
          'Categoria pai',
          [
            ['', 'Sem pai (categoria raiz)'],
            ...roots.map((category) => [category.id, category.name]),
          ],
          record.parentId
        ) +
        field('displayOrder', 'Ordem de exibição', {
          type: 'number',
          required: true,
          value: record.displayOrder ?? 0,
          min: 0,
          max: 2147483647,
          step: 1,
        })
    }
    if (!state.token || section !== state.section) return
    state.editing = { id, section }
    $('#editor-title').textContent =
      `${id ? 'Editar' : section === 'categories' ? 'Nova' : 'Novo'} ${definitions[section].singular}`
    $('#form-fields').innerHTML = fields
    message('#form-error')
    $('#editor').showModal()
  } catch (error) {
    message('#list-error', error.message)
  } finally {
    state.busy = false
    $('#create').disabled = false
  }
}

function formPayload(form, section) {
  const data = new FormData(form)
  const payload = Object.fromEntries(data)
  const nullable =
    section === 'books'
      ? ['isbn', 'subtitle', 'promoPrice', 'format']
      : section === 'authors'
        ? ['bio', 'nationality', 'birthDate']
        : ['description', 'parentId']
  nullable.forEach((key) => {
    if (payload[key] === '') payload[key] = null
  })
  const numeric =
    section === 'books'
      ? ['pageCount', 'publicationYear', 'price', 'promoPrice']
      : section === 'categories'
        ? ['parentId', 'displayOrder']
        : []
  numeric.forEach((key) => {
    if (payload[key] !== null) payload[key] = Number(payload[key])
  })
  if (section === 'books') {
    payload.authorIds = data.getAll('authorIds').map(Number)
    payload.categoryIds = data.getAll('categoryIds').map(Number)
  }
  if (section === 'categories' && !payload.slug.trim()) delete payload.slug
  return payload
}

$('#login-form').addEventListener('submit', async (event) => {
  event.preventDefault()
  const button = event.currentTarget.querySelector('button')
  button.disabled = true
  message('#login-error')
  try {
    const credentials = Object.fromEntries(new FormData(event.currentTarget))
    const { data } = await api('auth/login', { method: 'POST', body: credentials })
    state.token = data.token
    $('#login-form').elements.password.value = ''
    if (!sectionsFor(data.user.role).length) {
      await api('account/logout', { method: 'POST' }).catch(() => {})
      resetSession()
      throw new Error('Este painel exige uma conta de administrador, editor ou atendimento.')
    }
    state.role = data.user.role
    state.reviewBook = ''
    state.reviewStatus = ''
    $('#moderation-filters').reset()
    document.querySelectorAll('[data-section]').forEach((item) => {
      item.hidden = !sectionsFor(state.role).includes(item.dataset.section)
    })
    $('#account-name').textContent = data.user.fullName
    $('#account-role').textContent = {
      admin: 'Administrador',
      editor: 'Editor',
      support: 'Atendimento',
    }[state.role]
    $('#login-view').hidden = true
    $('#workspace').hidden = false
    setSection(state.role === 'support' ? 'reviews' : 'books')
  } catch (error) {
    message('#login-error', error.message)
  } finally {
    button.disabled = false
  }
})
$('#logout').addEventListener('click', async () => {
  if (state.busy) return
  const logoutToken = state.token
  $('#logout').disabled = true
  try {
    await api('account/logout', { method: 'POST' })
    if (state.token === logoutToken) resetSession()
  } catch (error) {
    message('#list-error', `Não foi possível encerrar a sessão no servidor. ${error.message}`)
  } finally {
    $('#logout').disabled = false
  }
})
document
  .querySelectorAll('[data-section]')
  .forEach((button) => button.addEventListener('click', () => setSection(button.dataset.section)))
$('#search-form').addEventListener('submit', (event) => {
  event.preventDefault()
  state.search = $('#search').value.trim()
  state.page = 1
  loadList()
})
$('#moderation-filters').addEventListener('submit', (event) => {
  event.preventDefault()
  if (state.busy) return
  state.reviewBook = $('#review-book').value.trim()
  state.reviewStatus = $('#review-status').value
  state.page = 1
  loadList()
})
$('#refresh').addEventListener('click', loadList)
$('#previous').addEventListener('click', () => {
  state.page--
  loadList()
})
$('#next').addEventListener('click', () => {
  state.page++
  loadList()
})
$('#create').addEventListener('click', () => openEditor())
$('#list-region').addEventListener('click', (event) => {
  if (state.busy) return
  const moderation = event.target.closest('[data-moderate]')
  if (moderation)
    return openModeration(Number(moderation.dataset.review), moderation.dataset.moderate)
  const media = event.target.closest('[data-media]')
  if (media) return openMedia(Number(media.dataset.media))
  const edit = event.target.closest('[data-edit]')
  if (edit) return openEditor(Number(edit.dataset.edit))
  const deletion = event.target.closest('[data-delete]')
  if (!deletion) return
  const record = state.records.find((item) => item.id === Number(deletion.dataset.delete))
  state.deleting = { id: record.id, section: state.section }
  $('#confirmation-message').textContent =
    `Excluir “${record.title ?? record.name}”? ${state.section === 'books' ? 'O livro sairá do catálogo. Seu registro e ISBN serão preservados.' : 'O registro será removido se não houver vínculos que impeçam a exclusão.'}`
  message('#delete-error')
  $('#confirmation').showModal()
})
document.querySelectorAll('[data-close]').forEach((button) =>
  button.addEventListener('click', () => {
    if (!state.busy) $(`#${button.dataset.close}`).close()
  })
)
document.querySelectorAll('dialog').forEach((dialog) =>
  dialog.addEventListener('cancel', (event) => {
    if (state.busy) event.preventDefault()
  })
)
$('#editor-form').addEventListener('submit', async (event) => {
  event.preventDefault()
  if (state.busy) return
  state.busy = true
  $('#save').disabled = true
  message('#form-error')
  const { id, section } = state.editing
  try {
    await api(`${section}${id ? `/${id}` : ''}`, {
      method: id ? 'PATCH' : 'POST',
      body: formPayload(event.currentTarget, section),
    })
    $('#editor').close()
    message('#notice', 'Registro salvo com sucesso.')
    await loadList()
  } catch (error) {
    message('#form-error', error.message)
  } finally {
    state.busy = false
    $('#save').disabled = false
  }
})
$('#confirm-delete').addEventListener('click', async () => {
  if (state.busy) return
  state.busy = true
  $('#confirm-delete').disabled = true
  message('#delete-error')
  try {
    await api(`${state.deleting.section}/${state.deleting.id}`, { method: 'DELETE' })
    $('#confirmation').close()
    message('#notice', 'Registro excluído com sucesso.')
    await loadList()
  } catch (error) {
    message('#delete-error', error.message)
  } finally {
    state.busy = false
    $('#confirm-delete').disabled = false
  }
})

function renderMedia(record) {
  state.media = record
  $('#media-title').textContent = `Arquivos · ${record.title}`
  $('#cover-preview').hidden = !record.coverUrl
  if (record.coverUrl) $('#cover-preview').src = record.coverUrl
  else $('#cover-preview').removeAttribute('src')
  $('#cover-status').textContent = record.coverUrl ? 'Capa enviada.' : 'Nenhuma capa enviada.'
  $('#ebook-status').textContent = record.hasEbook
    ? `E-book enviado · ${record.format?.toUpperCase()}. Armazenado de forma privada.`
    : 'Nenhum e-book enviado.'
  $('#remove-cover').disabled = !record.coverUrl
  $('#remove-ebook').disabled = !record.hasEbook
  $('#cover-form').reset()
  $('#ebook-form').reset()
}

async function openMedia(id) {
  if (state.busy || !['admin', 'editor'].includes(state.role)) return
  state.busy = true
  message('#list-error')
  try {
    const [{ data }, { data: limits }] = await Promise.all([
      api(`books/${id}`),
      api('books/upload-limits'),
    ])
    if (!state.token) return
    state.ebookLimit = limits.ebookMaxSizeMb
    $('#ebook-limit').textContent = `, até ${state.ebookLimit} MB`
    renderMedia(data)
    message('#media-error')
    message('#media-notice')
    $('#media-dialog').showModal()
  } catch (error) {
    message('#list-error', error.message)
  } finally {
    state.busy = false
  }
}

async function changeMedia(kind, form = null) {
  if (state.busy) return
  const file = form?.querySelector('input[type="file"]').files[0]
  if (form && !file) return
  const limit = kind === 'cover' ? 2 : state.ebookLimit
  if (file && file.size > limit * 1024 * 1024) {
    message('#media-error', `O arquivo excede o limite de ${limit} MB.`)
    return
  }
  state.busy = true
  const buttons = [...$('#media-dialog').querySelectorAll('button, input')]
  const disabled = buttons.map((button) => button.disabled)
  buttons.forEach((button) => {
    button.disabled = true
  })
  message('#media-error')
  message('#media-notice', form ? 'Enviando arquivo…' : 'Removendo arquivo…')
  try {
    const body = form ? new FormData() : undefined
    if (body) body.append(kind, file)
    const { data } = await api(`books/${state.media.id}/${kind}`, {
      method: form ? 'POST' : 'DELETE',
      body,
    })
    renderMedia(data)
    message(
      '#media-notice',
      'Arquivos atualizados. Para publicar, edite o status do livro na lista.'
    )
    await loadList()
  } catch (error) {
    message('#media-error', error.message)
    message('#media-notice')
  } finally {
    state.busy = false
    buttons.forEach((button, index) => {
      button.disabled = disabled[index]
    })
    $('#remove-cover').disabled = !state.media.coverUrl
    $('#remove-ebook').disabled = !state.media.hasEbook
  }
}
for (const kind of ['cover', 'ebook']) {
  $(`#${kind}-form`).addEventListener('submit', (event) => {
    event.preventDefault()
    changeMedia(kind, event.currentTarget)
  })
  $(`#remove-${kind}`).addEventListener('click', () => changeMedia(kind))
}

function openModeration(id, action) {
  if (
    state.busy ||
    !sectionsFor(state.role).includes('reviews') ||
    !['hide', 'restore'].includes(action)
  )
    return
  const review = state.records.find((item) => item.id === id)
  if (!review) return
  state.moderating = { id, action }
  $('#moderation-title').textContent =
    action === 'hide' ? 'Ocultar avaliação' : 'Restaurar avaliação'
  $('#moderation-summary').textContent =
    `Avaliação #${id} · Livro #${review.bookId} · Leitor #${review.userId} · Nota ${review.rating}/5`
  $('#moderation-comment').textContent = review.comment || 'Sem comentário.'
  $('#moderation-reason-label').hidden = action === 'restore'
  $('#moderation-reason').required = action === 'hide'
  $('#moderation-reason').value = review.hiddenReason || ''
  $('#moderation-explanation').textContent =
    action === 'hide'
      ? 'A avaliação sairá da lista pública e do cálculo da média. A alteração será auditada.'
      : 'A avaliação voltará à lista pública e ao cálculo da média. A alteração será auditada.'
  message('#moderation-error')
  $('#moderation-dialog').showModal()
}

async function submitModeration(event) {
  event.preventDefault()
  if (state.busy || !state.moderating || !sectionsFor(state.role).includes('reviews')) return
  const { id, action } = state.moderating
  const reason = $('#moderation-reason').value.trim()
  if (action === 'hide' && !reason) {
    message('#moderation-error', 'Informe um motivo para ocultar.')
    return
  }
  state.busy = true
  $('#moderation-save').disabled = true
  message('#moderation-error')
  try {
    await api(`reviews/${id}/${action}`, {
      method: 'POST',
      ...(action === 'hide' ? { body: { reason } } : {}),
    })
    $('#moderation-dialog').close()
    state.moderating = null
    message(
      '#notice',
      action === 'hide'
        ? 'Avaliação ocultada. Média atualizada e ação auditada.'
        : 'Avaliação restaurada. Média atualizada e ação auditada.'
    )
    await loadList()
  } catch (error) {
    message('#moderation-error', error.message)
  } finally {
    state.busy = false
    $('#moderation-save').disabled = false
  }
}
$('#moderation-form').addEventListener('submit', submitModeration)
