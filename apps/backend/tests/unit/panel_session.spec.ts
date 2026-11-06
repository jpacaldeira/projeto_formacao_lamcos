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
