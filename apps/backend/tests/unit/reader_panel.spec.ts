import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import { test } from '@japa/runner'

async function harness(fetch: (...args: any[]) => Promise<any>, formData: any = FormData) {
  const source = await readFile(new URL('../../public/leitor/app.js', import.meta.url), 'utf8')
  const elements = new Map()
  const handlers = new Map()
  const document = {
    querySelector(selector: string) {
      if (!elements.has(selector))
        elements.set(selector, {
          hidden: false,
          textContent: '',
          innerHTML: '',
          disabled: false,
          classList: { toggle() {} },
          setAttribute() {},
          removeAttribute() {},
          reset() {},
          focus() {},
          addEventListener() {},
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
    confirm: () => true,
  }
  runInNewContext(
    `${source}\nglobalThis.harness = { state, api, resetSession, bookCard, downloadBook, readBook };`,
    context
  )
  return { ...context.harness, document, handlers, context }
}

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
