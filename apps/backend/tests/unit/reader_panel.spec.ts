import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import { test } from '@japa/runner'

test('Leitor | pode cancelar abertura pendente sem abrir engine tardio ou gravar progresso', async ({
  assert,
}) => {
  const requests: string[] = []
  const h = await harness(async (url) => {
    requests.push(url)
    return {
      status: 200,
      ok: true,
      json: async () => ({
        data: { url: '/api/v1/library/1/file?signature=curta', format: 'pdf', progress: null },
      }),
    }
  })
  Object.assign(h.state, { token: 'teste', book: { id: 1, title: 'Lento' } })
  let finish: any
  let signal: AbortSignal
  let destroyed = false
  h.context.OrelhaReader = {
    open: (options: any) => {
      signal = options.signal
      return new Promise((resolve) => {
        finish = resolve
      })
    },
  }
  const opening = h.readBook()
  await new Promise(setImmediate)
  assert.isTrue(h.state.reader.opening)
  await h.closeReading()
  assert.isTrue(signal!.aborted)
  await opening
  finish({
    chapters: [],
    destroy() {
      destroyed = true
    },
  })
  await new Promise(setImmediate)
  assert.isTrue(destroyed)
  assert.isNull(h.state.reader)
  assert.lengthOf(requests, 1)
})

async function harness(fetch: (...args: any[]) => Promise<any>, formData: any = FormData) {
  const source = await readFile(new URL('../../public/leitor/app.js', import.meta.url), 'utf8')
  const elements = new Map()
  const handlers = new Map()
  const document = {
    fullscreenElement: null as any,
    fullscreenEnabled: true,
    async exitFullscreen() {
      this.fullscreenElement = null
    },
    querySelector(selector: string) {
      if (!elements.has(selector))
        elements.set(selector, {
          hidden: false,
          textContent: '',
          innerHTML: '',
          disabled: false,
          classList: { toggle() {} },
          attributes: new Map<string, string>(),
          listeners: new Map<string, (...args: any[]) => unknown>(),
          setAttribute(name: string, value: string) {
            this.attributes.set(name, value)
          },
          getAttribute(name: string) {
            return this.attributes.get(name)
          },
          removeAttribute() {},
          reset() {},
          focus() {},
          addEventListener(type: string, handler: (...args: any[]) => unknown) {
            this.listeners.set(type, handler)
          },
          showModal() {
            this.open = true
          },
          close() {
            this.open = false
          },
          elements: {
            position: { value: '' },
            percentage: { value: '' },
            lastDevice: { value: '' },
          },
        })
      return elements.get(selector)
    },
    querySelectorAll: () => [],
    addEventListener: (type: string, handler: any) => handlers.set(type, handler),
  }
  const context: any = {
    document,
    fetch,
    location: { origin: 'http://localhost:3333' },
    URL,
    URLSearchParams,
    FormData: formData,
    AbortController,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    confirm: () => true,
  }
  runInNewContext(
    `${source}\nglobalThis.harness = { state, api, resetSession, bookCard, downloadBook, readBook, closeReading, saveReading, toggleReadingFullscreen, updateFullscreenButton };`,
    context
  )
  return { ...context.harness, document, handlers, context }
}

test('Leitor | tela cheia usa o conteúdo e mantém o diálogo ao entrar e sair', async ({
  assert,
}) => {
  const h = await harness(async () => {
    throw new Error('Tela cheia não precisa consultar a API')
  })
  const dialog = h.document.querySelector('#reading-dialog')
  const content = h.document.querySelector('#reading-content')
  const button = h.document.querySelector('#reading-fullscreen')
  dialog.open = true
  dialog.requestFullscreen = () => {
    throw new TypeError('Dialog elements are invalid')
  }
  content.requestFullscreen = async () => {
    h.document.fullscreenElement = content
  }
  await h.toggleReadingFullscreen()
  h.updateFullscreenButton()
  assert.strictEqual(h.document.fullscreenElement, content)
  assert.equal(button.getAttribute('aria-pressed'), 'true')
  assert.equal(button.textContent, 'Sair da tela cheia')
  assert.isTrue(dialog.open)
  await h.toggleReadingFullscreen()
  h.updateFullscreenButton()
  assert.isNull(h.document.fullscreenElement)
  assert.equal(button.getAttribute('aria-pressed'), 'false')
  assert.isTrue(dialog.open)
})

test('Leitor | Escape sai da tela cheia e fechar a leitura encerra ambos', async ({ assert }) => {
  const h = await harness(async () => {
    throw new Error('Sem posição nova, não deve gravar progresso')
  })
  const dialog = h.document.querySelector('#reading-dialog')
  const content = h.document.querySelector('#reading-content')
  let destroyed = false
  const session = { version: h.state.version, engine: { destroy: () => (destroyed = true) } }
  h.state.reader = session
  h.document.fullscreenElement = content
  dialog.open = true
  let prevented = false
  dialog.listeners.get('cancel')({ preventDefault: () => (prevented = true) })
  await new Promise(setImmediate)
  assert.isTrue(prevented)
  assert.isNull(h.document.fullscreenElement)
  assert.isTrue(dialog.open)
  assert.strictEqual(h.state.reader, session)
  assert.isFalse(destroyed)
  h.document.fullscreenElement = content
  await h.closeReading()
  assert.isNull(h.document.fullscreenElement)
  assert.isFalse(dialog.open)
  assert.isTrue(destroyed)
})

test('Leitor | rejeição de tela cheia preserva a leitura e explica a falha sem atribuí-la ao navegador', async ({
  assert,
}) => {
  const h = await harness(async () => ({}))
  const dialog = h.document.querySelector('#reading-dialog')
  const content = h.document.querySelector('#reading-content')
  const session = { location: { position: '3' } }
  h.state.reader = session
  dialog.open = true
  content.requestFullscreen = async () => {
    throw new TypeError('Rejeitado')
  }
  await h.toggleReadingFullscreen()
  assert.isTrue(dialog.open)
  assert.strictEqual(h.state.reader, session)
  assert.isFalse(h.document.querySelector('#reading-error').hidden)
  assert.equal(
    h.document.querySelector('#reading-error').textContent,
    'Não foi possível abrir a tela cheia. Tente novamente.'
  )
})

test('Leitor | mudança de tela cheia não redimensiona uma sessão já encerrada', async ({
  assert,
}) => {
  const h = await harness(async () => ({}))
  let resized = false
  h.state.reader = { engine: { resize: () => (resized = true) } }
  h.updateFullscreenButton()
  h.state.reader = null
  await new Promise(setImmediate)
  assert.isFalse(resized)
})

test('Leitor | 401 atual limpa dados pessoais e 401 antigo não apaga sessão nova', async ({
  assert,
}) => {
  let respond: any
  const h = await harness(
    () =>
      new Promise((resolve) => {
        respond = resolve
      })
  )
  h.state.token = 'antigo'
  const pending = h.api('library').catch(() => {})
  h.state.token = 'novo'
  h.state.version++
  respond({ status: 401, ok: false, json: async () => ({}) })
  await pending
  assert.equal(h.state.token, 'novo')
  h.document.querySelector('#records').innerHTML = 'dados privados'
  const current = h.api('library').catch(() => {})
  respond({ status: 401, ok: false, json: async () => ({}) })
  await current
  assert.isNull(h.state.token)
  assert.isTrue(h.document.querySelector('#workspace').hidden)
  assert.equal(h.document.querySelector('#records').innerHTML, '')
})

test('Leitor | abertura usa URL curta e posição da API; fechar salva posição antes de destruir leitor', async ({
  assert,
}) => {
  const requests: any[] = []
  const h = await harness(async (url, options) => {
    requests.push({ url, ...options })
    return {
      status: 200,
      ok: true,
      json: async () => ({
        data: {
          url: '/api/v1/library/1/file?signature=curta',
          expiresIn: 300,
          format: 'pdf',
          progress: { position: '2', percentage: 50 },
        },
      }),
    }
  })
  Object.assign(h.state, { token: 'token-sintetico', book: { id: 1, title: 'Teste' } })
  let engineOptions: any
  let destroyed = false
  h.context.OrelhaReader = {
    open: async (options: any) => {
      engineOptions = options
      options.onLocation({ position: '2', percentage: 50, label: 'Página 2 de 4' })
      return {
        chapters: [],
        destroy: () => {
          destroyed = true
        },
      }
    },
  }
  await h.readBook()
  assert.equal(engineOptions.position, '2')
  assert.include(engineOptions.url, 'signature=curta')
  assert.equal(engineOptions.headers.Authorization, 'Bearer token-sintetico')
  assert.notInclude(engineOptions.url, 'token-sintetico')
  await h.closeReading()
  assert.equal(requests[1].url, '/api/v1/library/1/progress')
  assert.equal(requests[1].method, 'PUT')
  assert.equal(JSON.parse(requests[1].body).position, '2')
  assert.equal(JSON.parse(requests[1].body).percentage, 50)
  assert.isTrue(destroyed)
  assert.isNull(h.state.reader)
})

test('Leitor | progresso novo espera a gravação anterior e fechar confirma a última posição', async ({
  assert,
}) => {
  const requests: any[] = []
  const responses: any[] = []
  const h = await harness(async (_url, options) => {
    requests.push(JSON.parse(options.body))
    return new Promise((resolve) => responses.push(resolve))
  })
  h.state.token = 'sessao'
  const session = {
    bookId: 1,
    version: h.state.version,
    revision: 1,
    savedRevision: 0,
    location: { position: '2', percentage: 50 },
    engine: { destroy() {} },
  }
  h.state.reader = session
  const closing = h.closeReading()
  session.location = { position: '3', percentage: 75 }
  session.revision = 2
  assert.lengthOf(requests, 1)
  responses[0]({ status: 200, ok: true, json: async () => ({}) })
  await new Promise(setImmediate)
  assert.lengthOf(requests, 2)
  assert.equal(requests[0].position, '2')
  assert.equal(requests[1].position, '3')
  responses[1]({ status: 200, ok: true, json: async () => ({}) })
  await closing
  assert.equal(session.savedRevision, 2)
  assert.isNull(h.state.reader)
})

test('Leitor | um único arquivo no formato atual da resposta, mesmo com cadastro antigo na tela', async ({
  assert,
}) => {
  for (const format of ['pdf', 'epub']) {
    const downloads: string[] = []
    let calls = 0
    const content =
      format === 'pdf' ? new TextEncoder().encode('%PDF-1.4\nconteudo') : new Uint8Array(58)
    if (format === 'epub') {
      content[0] = 0x50
      content[1] = 0x4b
      content.set(new TextEncoder().encode('mimetypeapplication/epub+zip'), 30)
    }
    const h = await harness(async () => {
      calls++
      return calls === 1
        ? {
            status: 200,
            ok: true,
            json: async () => ({ data: { url: '/api/v1/library/1/file?signature=sintetica' } }),
          }
        : {
            status: 200,
            ok: true,
            headers: new Headers({
              'content-type': format === 'pdf' ? 'application/pdf' : 'application/epub+zip',
            }),
            blob: async () => new Blob([content]),
          }
    })
    h.state.token = 'sessao'
    h.state.book = { id: 1, format: format === 'pdf' ? 'epub' : 'pdf' }
    h.document.body = { append() {} }
    h.document.createElement = () => ({
      download: '',
      click() {
        downloads.push(this.download)
      },
      remove() {},
    })
    h.context.TextDecoder = TextDecoder
    h.context.setTimeout = (fn: () => void) => fn()
    await h.downloadBook()
    assert.deepEqual(downloads, [`livro-1.${format}`])
    assert.equal(calls, 2)
  }
})

test('Leitor | envia token no header e payload numérico de progresso', async ({ assert }) => {
  const requests: any[] = []
  const h = await harness(async (url, options) => {
    requests.push({ url, ...options })
    return { status: 200, ok: true, json: async () => ({ data: {} }) }
  })
  h.state.token = 'token-sintetico'
  await h.api('library/3/progress', {
    method: 'PUT',
    body: { position: '12', percentage: 25.5, lastDevice: 'web' },
  })
  assert.equal(requests[0].headers.Authorization, 'Bearer token-sintetico')
  assert.notInclude(requests[0].url, 'token-sintetico')
  assert.equal(JSON.parse(requests[0].body).percentage, 25.5)
  assert.equal(requests[0].redirect, 'error')
})

test('Leitor | escapa títulos e bloqueia capa com esquema executável', async ({ assert }) => {
  const h = await harness(async () => ({}))
  const html = h.bookCard({
    id: 1,
    title: '<img src=x onerror=alert(1)>',
    coverUrl: 'javascript:alert(1)',
    publisher: '<script>',
    averageRating: null,
    price: 5,
  })
  assert.notInclude(html, '<img')
  assert.notInclude(html, '<script>')
  assert.include(html, '&lt;img')
  assert.notInclude(html, 'javascript:')
})

test('Leitor | download nunca encaminha Bearer para origem externa ou rota inesperada', async ({
  assert,
}) => {
  for (const url of ['https://externo.test/api/v1/library/1/file', '/api/v1/account/profile']) {
    let calls = 0
    const h = await harness(async () => {
      calls++
      return { status: 200, ok: true, json: async () => ({ data: { url } }) }
    })
    h.state.token = 'token-sintetico'
    h.state.book = { id: 1, format: 'pdf' }
    await assert.rejects(
      () => h.downloadBook(),
      'A API retornou um endereço de download inesperado.'
    )
    assert.equal(calls, 1)
  }
})

test('Leitor | falha de navegação preserva seção e página dos registros visíveis', async ({
  assert,
}) => {
  const h = await harness(async () => ({ status: 503, ok: false, json: async () => ({}) }))
  h.state.token = 'sessao'
  const click = (button: any) =>
    h.handlers.get('click')({
      target: { closest: () => button },
      preventDefault() {},
    })
  click({ dataset: { section: 'library' }, type: 'button' })
  await new Promise(setImmediate)
  assert.equal(h.state.section, 'catalog')
  click({ dataset: {}, type: 'button', id: 'next' })
  await new Promise(setImmediate)
  assert.equal(h.state.page, 1)
})

test('Leitor | campo id da marcação não esconde a identidade do formulário', async ({ assert }) => {
  const requests: any[] = []
  const h = await harness(
    async (url, options) => {
      requests.push({ url, ...options })
      return { status: 503, ok: false, json: async () => ({}) }
    },
    class {
      constructor(form: any) {
        return form.entries
      }
    }
  )
  h.state.book = { id: 7 }
  h.handlers.get('submit')({
    preventDefault() {},
    target: {
      id: { value: '' },
      getAttribute: () => 'annotation-form',
      entries: [
        ['id', ''],
        ['type', 'bookmark'],
        ['startPosition', '12'],
        ['color', '#abcdef'],
        ['note', 'Nota'],
      ],
    },
  })
  await new Promise(setImmediate)
  assert.equal(requests[0].url, '/api/v1/library/7/annotations')
  assert.equal(requests[0].method, 'POST')
  assert.isNull(JSON.parse(requests[0].body).endPosition)
})
