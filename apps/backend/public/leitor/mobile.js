/* global OrelhaReader, OrelhaAnnotations */
const reader = document.querySelector('#reader')
const viewport = document.querySelector('#viewport')
const content = document.querySelector('#content')
const canvas = document.querySelector('#pdf')
const pdfPage = document.querySelector('#pdf-page')
const pdfText = document.querySelector('#pdf-text')
const pdfHighlights = document.querySelector('#pdf-highlights')
const annotationsDialog = document.querySelector('#annotations')
const notice = document.querySelector('#notice')
const previous = document.querySelector('#previous')
const next = document.querySelector('#next')
const pageLabel = document.querySelector('#page-label')
const percentage = document.querySelector('#percentage')
const meter = document.querySelector('#reading-progress')
const panel = document.querySelector('#reader-panel')
const tools = document.querySelector('#reader-tools')
const appearanceFields = document.querySelector('#reader-appearance')
const chapterList = document.querySelector('#reader-chapters')
const pageForm = document.querySelector('#reader-page-form')
const pageInput = document.querySelector('#reader-page')
const sizeInput = document.querySelector('#reader-size')
const sizeValue = document.querySelector('#reader-size-value')
const spacingInput = document.querySelector('#reader-spacing')
const progressInput = document.querySelector('#reader-progress-format')
const themes = {
  paper: { background: '#f2e8d1', ink: '#24334b', selection: '#d9b975' },
  blue: { background: '#1b1b28', ink: '#fff5d6', selection: '#a697bf' },
  white: { background: '#ffffff', ink: '#202020', selection: '#d6d6d6' },
  black: { background: '#111111', ink: '#f2f2f2', selection: '#a9a9a9' },
}
let appearance = { theme: 'paper', size: 18, spacing: 1.65, progress: 'percentage' }
const assetBase = location.pathname.replace(/\/mobile$/, '')
const apiPrefix = assetBase.replace(/\/leitor$/, '')
const controller = new AbortController()

let opening = false
let engine
let annotations
let locationState
let publicationPages
let pendingTurn = false
let rendering = false
let resizing = false
let resizeFrame

function send(message) {
  const data = JSON.stringify(message)
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(data)
  else if (parent !== window) parent.postMessage(data, location.origin)
}

function updateControls() {
  previous.disabled = !engine || rendering || locationState?.atStart === true
  next.disabled = !engine || rendering || locationState?.atEnd === true
  annotations?.updateControls()
  for (const field of panel.querySelectorAll('input, select, #reader-chapters button, #reader-page-form button')) {
    field.disabled = rendering
  }
}

function presentLocation(position) {
  const lastPosition = locationState?.position
  locationState = position
  showProgress(position)
  if (pendingTurn && position.position !== lastPosition) {
    pendingTurn = false
    if (reader.dataset.format === 'pdf') viewport.scrollTop = 0
    const anchor = position.page ? 'page:' + position.page : position.position
    send({ kind: 'location', position: anchor, percentage: position.percentage })
  }
  updateControls()
}

function showProgress(position) {
  if (!position) return
  meter.value = position.percentage
  pageLabel.textContent = position.label
  const total = position.total || publicationPages
  const page = position.page || (total && 1 + Math.round((total - 1) * position.percentage / 100))
  const showPages = appearance.progress === 'pages' && total
  percentage.textContent = showPages ? page + '/' + total : Math.round(position.percentage) + '%'
  percentage.title = showPages && !position.page ? 'Estimativa de páginas do livro inteiro' : ''
}

function restoreAppearance(saved) {
  if (!saved || typeof saved !== 'object') return
  if (Object.hasOwn(themes, saved.theme)) appearance.theme = saved.theme
  if (Number.isInteger(saved.size) && saved.size >= 12 && saved.size <= 26) appearance.size = saved.size
  if ([1.4, 1.65, 1.9].includes(saved.spacing)) appearance.spacing = saved.spacing
  if (saved.progress === 'pages') appearance.progress = 'pages'
}

function epubAppearance() {
  return { ...themes[appearance.theme], size: appearance.size, spacing: appearance.spacing }
}

async function open({ file, format, token, position, compact, publicationPages: pageCount, appearance: saved }) {
  if (opening || !['pdf', 'epub'].includes(format) || typeof file !== 'string' ||
      typeof token !== 'string' || !token) return

  let url
  try {
    url = new URL(file, location.origin)
  } catch {
    return
  }
  const libraryPath = url.pathname.slice(apiPrefix.length)
  if (url.origin !== location.origin || !url.pathname.startsWith(apiPrefix + '/api/v1/') ||
      !/^\/api\/v1\/library\/[1-9]\d*\/file$/.test(libraryPath) || !url.search) return

  opening = true
  publicationPages = Number.isSafeInteger(pageCount) && pageCount > 0 ? pageCount : undefined
  reader.dataset.format = format
  if (compact === true) reader.dataset.compact = 'true'
  restoreAppearance(saved)
  reader.dataset.theme = appearance.theme
  pdfPage.hidden = format !== 'pdf'
  try {
    engine = await OrelhaReader.open({
      url: url.href,
      format,
      headers: { Authorization: 'Bearer ' + token },
      position: typeof position === 'string' ? position : undefined,
      host: format === 'pdf' ? viewport : content,
      canvas,
      textLayer: pdfText,
      highlightsLayer: pdfHighlights,
      onSelection: (excerpt) => annotations?.selected(excerpt),
      onKeyDown: navigateWithKeyboard,
      signal: controller.signal,
      assetBase,
      fitHeight: true,
      appearance: epubAppearance(),
      onLocation: presentLocation,
      onWarning: (message) => send({ kind: 'warning', message }),
    })
    notice.hidden = true
    annotations = OrelhaAnnotations.setup({
      endpoint: url.origin + url.pathname.replace(/\/file$/, '/annotations'),
      token,
      format,
      engine,
      signal: controller.signal,
      position: () => locationState,
      jump,
      canJump: () => !rendering,
      onExpired: () => send({ kind: 'session-expired' }),
    })
    document.querySelector('#reader-contents').textContent = format === 'pdf' ? 'Ir para página' : 'Sumário'
    document.querySelector('#epub-typography').hidden = format === 'pdf'
    updateControls()
    send({ kind: 'ready' })
  } catch {
    send({ kind: 'error', message: 'Não foi possível abrir o arquivo. Reabra o livro para tentar novamente.' })
  }
}

function receive(event) {
  const native = window.ReactNativeWebView && !event.source
  const framed = parent !== window && event.source === parent && event.origin === location.origin
  if ((!native && !framed) || typeof event.data !== 'string') return
  try {
    const data = JSON.parse(event.data)
    if (data?.kind === 'open') void open(data)
    if (data?.kind === 'tool' && engine && ['tools', 'appearance'].includes(data.name)) showPanel(data.name)
  } catch {
    // Ignore messages that are not part of the reader protocol.
  }
}

function scheduleResize() {
  if (!engine) return
  resizing = true
  cancelAnimationFrame(resizeFrame)
  resizeFrame = requestAnimationFrame(() => {
    if (rendering) return
    resizing = false
    pendingTurn = false
    rendering = true
    updateControls()
    Promise.resolve(engine.resize())
      .catch(() => undefined)
      .finally(() => {
        rendering = false
        updateControls()
        if (resizing) scheduleResize()
      })
  })
}

async function move(action, error) {
  if (!engine || rendering) return
  rendering = true
  pendingTurn = true
  engine.clearSelection()
  updateControls()
  try {
    await action()
  } catch {
    pendingTurn = false
    send(error)
  } finally {
    rendering = false
    updateControls()
    if (resizing) scheduleResize()
  }
}

function turn(forward) {
  if ((forward ? next : previous).disabled) return
  return move(() => forward ? engine.next() : engine.previous(), {
    kind: 'error', message: 'Não foi possível trocar de página. Reabra o livro para renovar o acesso.',
  })
}

function jump(item) {
  if (rendering) return false
  const position = item.startPosition
  const target = reader.dataset.format === 'pdf' ? OrelhaReader.pdfAnchor(position)?.page
    : position.startsWith('epubcfi(') ? position : undefined
  if (!target || (typeof target === 'number' && target > locationState?.total)) {
    send({ kind: 'warning', message: 'A marcação não está disponível nesta edição.' })
    return true
  }
  void move(() => engine.go(target, item.type === 'highlight' ? item : undefined), {
    kind: 'warning', message: 'A marcação não está disponível nesta edição.',
  })
  return true
}

function showPanel(name) {
  if (annotationsDialog.open) annotationsDialog.close()
  tools.hidden = name !== 'tools'
  appearanceFields.hidden = name !== 'appearance'
  chapterList.hidden = name !== 'contents'
  pageForm.hidden = name !== 'page'
  document.querySelector('#panel-title').textContent = {
    tools: 'Ferramentas', appearance: 'Aparência', contents: 'Sumário', page: 'Ir para página',
  }[name]
  if (name === 'appearance') {
    for (const choice of appearanceFields.querySelectorAll('input[name="theme"]')) {
      choice.checked = choice.value === appearance.theme
    }
    sizeInput.value = String(appearance.size)
    sizeValue.value = String(appearance.size)
    spacingInput.value = String(appearance.spacing)
    progressInput.value = appearance.progress
  }
  if (name === 'page') {
    pageInput.value = String(locationState.page)
    pageInput.max = String(locationState.total)
    document.querySelector('#reader-page-label').textContent = 'Página de 1 a ' + locationState.total
  }
  if (!panel.open) panel.showModal()
  document.querySelector('#panel-close').focus()
}

async function changeAppearance(event) {
  if (rendering) return
  const field = event.target
  if (field === progressInput) {
    appearance.progress = field.value === 'pages' ? 'pages' : 'percentage'
    showProgress(locationState)
  } else if (field === sizeInput) {
    appearance.size = Number(field.value)
  } else if (field === spacingInput) {
    appearance.spacing = Number(field.value)
  } else if (Object.hasOwn(themes, field.value)) {
    appearance.theme = field.value
  } else {
    return
  }
  reader.dataset.theme = appearance.theme
  send({ kind: 'appearance', value: appearance })
  if (field !== progressInput && engine.setAppearance) {
    pendingTurn = false
    rendering = true
    engine.clearSelection()
    updateControls()
    try {
      await engine.setAppearance(epubAppearance())
    } catch {
      send({ kind: 'warning', message: 'Não foi possível aplicar a aparência ao capítulo.' })
    } finally {
      rendering = false
      updateControls()
      if (resizing) scheduleResize()
    }
  }
}

function restoreToolFocus() {
  if (!panel.open && !annotationsDialog.open) send({ kind: 'tool-closed' })
}

panel.addEventListener('close', restoreToolFocus)
annotationsDialog.addEventListener('close', restoreToolFocus)
document.querySelector('#panel-close').addEventListener('click', () => panel.close())
appearanceFields.addEventListener('change', (event) => void changeAppearance(event))
sizeInput.addEventListener('input', () => { sizeValue.value = sizeInput.value })
document.querySelector('#reader-marks').addEventListener('click', () => {
  panel.close()
  document.querySelector('#annotations-open').click()
})
document.querySelector('#reader-contents').addEventListener('click', () => {
  if (reader.dataset.format === 'pdf') {
    showPanel('page')
    return
  }
  chapterList.replaceChildren()
  for (const chapter of engine.getContents()) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = chapter.title
    button.addEventListener('click', () => {
      if (rendering) return
      panel.close()
      void move(() => engine.go(chapter.value), { kind: 'warning', message: 'Não foi possível abrir este capítulo.' })
    })
    chapterList.append(button)
  }
  showPanel('contents')
  updateControls()
})
function goToPage() {
  if (rendering || !pageInput.reportValidity()) return
  const page = pageInput.valueAsNumber
  panel.close()
  void move(() => engine.go(page), { kind: 'warning', message: 'Não foi possível abrir esta página.' })
}

document.querySelector('#reader-page-go').addEventListener('click', goToPage)
pageInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') goToPage()
})

function navigateWithKeyboard(event) {
  if (panel.open || annotationsDialog.open || event.defaultPrevented ||
      event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    void turn(event.key === 'ArrowRight')
  }
}

window.addEventListener('message', receive)
document.addEventListener('message', receive)
previous.addEventListener('click', () => void turn(false))
next.addEventListener('click', () => void turn(true))
document.addEventListener('keydown', navigateWithKeyboard)
new ResizeObserver(scheduleResize).observe(viewport)
window.addEventListener('pagehide', () => controller.abort(), { once: true })
