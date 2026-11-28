/* global OrelhaReader */
const reader = document.querySelector('#reader')
const viewport = document.querySelector('#viewport')
const content = document.querySelector('#content')
const canvas = document.querySelector('#pdf')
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
}

function presentLocation(position) {
  const lastPosition = locationState?.position
  locationState = position
  pageLabel.textContent = position.label
  percentage.textContent = Math.round(position.percentage) + '%'
  if (pendingTurn && position.position !== lastPosition) {
    pendingTurn = false
    if (reader.dataset.format === 'pdf') viewport.scrollTop = 0
    send({ kind: 'location', position: position.position, percentage: position.percentage })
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
  canvas.hidden = format !== 'pdf'
  try {
    engine = await OrelhaReader.open({
      url: url.href,
      format,
      headers: { Authorization: 'Bearer ' + token },
      position: typeof position === 'string' ? position : undefined,
      host: format === 'pdf' ? viewport : content,
      canvas,
      signal: controller.signal,
      assetBase,
      fitHeight: true,
      onLocation: presentLocation,
      onWarning: (message) => send({ kind: 'warning', message }),
    })
    notice.hidden = true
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

async function turn(forward) {
  if ((forward ? next : previous).disabled) return
  rendering = true
  pendingTurn = true
  updateControls()
  try {
    await (forward ? engine.next() : engine.previous())
  } catch {
    pendingTurn = false
    send({ kind: 'error', message: 'Não foi possível trocar de página. Reabra o livro para renovar o acesso.' })
  } finally {
    rendering = false
    updateControls()
    if (resizing) scheduleResize()
  }
}

window.addEventListener('message', receive)
document.addEventListener('message', receive)
previous.addEventListener('click', () => void turn(false))
next.addEventListener('click', () => void turn(true))
document.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    void turn(event.key === 'ArrowRight')
  }
})
new ResizeObserver(scheduleResize).observe(viewport)
window.addEventListener('pagehide', () => controller.abort(), { once: true })
