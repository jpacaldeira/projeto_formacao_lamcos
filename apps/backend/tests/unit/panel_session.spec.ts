import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import { test } from '@japa/runner'

test('Painel | 401 antigo não encerra uma sessão nova', async ({ assert }) => {
  const source = await readFile(new URL('../../public/painel/app.js', import.meta.url), 'utf8')
  const elements = new Map()
  const document = {
    querySelector(selector: string) {
      if (!elements.has(selector)) {
        elements.set(selector, {
          hidden: false,
          textContent: '',
          elements: { password: { value: '' } },
          addEventListener() {},
        })
      }
      return elements.get(selector)
    },
    querySelectorAll() {
      return []
    },
  }
  let respond!: (value: unknown) => void
  const context = {
    document,
    fetch: () =>
      new Promise((resolve) => {
        respond = resolve
      }),
    harness: undefined as unknown as {
      state: { token: string }
      api: (path: string) => Promise<unknown>
    },
  }
  runInNewContext(`${source}\nglobalThis.harness = { state, api }`, context)
  context.harness.state.token = 'sessao-antiga'
  const pending = context.harness.api('books').catch(() => {})
  context.harness.state.token = 'sessao-nova'
  respond({ status: 401, ok: false, json: async () => ({}) })
  await pending
  assert.equal(context.harness.state.token, 'sessao-nova')
  assert.isFalse(document.querySelector('#workspace').hidden)
})

test('Painel | envia FormData sem converter para JSON ou definir boundary manualmente', async ({
  assert,
}) => {
  const source = await readFile(new URL('../../public/painel/app.js', import.meta.url), 'utf8')
  const requests: { headers: Record<string, string>; body: unknown }[] = []
  const context = {
    document: { querySelector: () => ({ addEventListener() {} }), querySelectorAll: () => [] },
    FormData,
    fetch: async (_url: string, options: { headers: Record<string, string>; body: unknown }) => {
      requests.push(options)
      return { status: 200, ok: true, json: async () => ({ data: {} }) }
    },
    harness: undefined as unknown as {
      state: { token: string }
      api: (path: string, options: { method: string; body: unknown }) => Promise<unknown>
    },
  }
  runInNewContext(`${source}\nglobalThis.harness = { state, api }`, context)
  context.harness.state.token = 'token-de-teste'
  const multipart = new FormData()
  multipart.append('cover', new Blob(['imagem-sintetica'], { type: 'image/png' }), 'capa.png')
  await context.harness.api('books/1/cover', { method: 'POST', body: multipart })
  assert.strictEqual(requests[0].body, multipart)
  assert.equal(requests[0].headers.Authorization, 'Bearer token-de-teste')
  assert.notProperty(requests[0].headers, 'Content-Type')
  await context.harness.api('books/1', { method: 'PATCH', body: { title: 'Título' } })
  assert.equal(requests[1].headers['Content-Type'], 'application/json')
  assert.equal(requests[1].body, JSON.stringify({ title: 'Título' }))
})
