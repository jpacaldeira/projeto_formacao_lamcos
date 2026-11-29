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
const assetBase = location.pathname.replace(/\/mobile$/, '')
const apiPrefix = assetBase.replace(/\/leitor$/, '')
const controller = new AbortController()

let opening = false
let engine
let annotations
let locationState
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
}

function presentLocation(position) {
  const lastPosition = locationState?.position
  locationState = position
  pageLabel.textContent = position.label
  percentage.textContent = Math.round(position.percentage) + '%'
  if (pendingTurn && position.position !== lastPosition) {
    pendingTurn = false
    if (reader.dataset.format === 'pdf') viewport.scrollTop = 0
    const anchor = position.page ? 'page:' + position.page : position.position
    send({ kind: 'location', position: anchor, percentage: position.percentage })
  }
  updateControls()
}

async function open({ file, format, token, position }) {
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
  reader.dataset.format = format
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
    updateControls()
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

function navigateWithKeyboard(event) {
  if (annotationsDialog.open || event.defaultPrevented ||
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
