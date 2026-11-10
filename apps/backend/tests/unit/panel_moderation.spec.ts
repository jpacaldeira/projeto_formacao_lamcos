import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import { test } from '@japa/runner'

async function harness() {
  const requests: any[] = []
  const elements = new Map()
  const document = {
    querySelector(selector: string) {
      if (!elements.has(selector))
        elements.set(selector, {
          value: '',
          textContent: '',
          innerHTML: '',
          hidden: false,
          disabled: false,
          setAttribute() {},
          addEventListener() {},
          showModal() {},
          close() {},
        })
      return elements.get(selector)
    },
    querySelectorAll: () => [],
  }
  const source = await readFile(new URL('../../public/painel/app.js', import.meta.url), 'utf8')
  const context: any = {
    document,
    URLSearchParams,
    fetch: async (url: string, options: any) => {
      requests.push({ url, ...options })
      return {
        status: 200,
        ok: true,
        json: async () => ({ data: [], metadata: { total: 0, lastPage: 1 } }),
      }
    },
  }
  runInNewContext(
    source +
      '\nglobalThis.harness = { state, sectionsFor, loadList, rowContent, openModeration, submitModeration };',
    context
  )
  return { ...context.harness, document, requests }
}

test('Moderação | atendimento só recebe moderação; editor só catálogo; admin recebe ambos', async ({
  assert,
}) => {
  const h = await harness()
  assert.deepEqual(Array.from(h.sectionsFor('support')), ['reviews'])
  assert.deepEqual(Array.from(h.sectionsFor('editor')), ['books', 'authors', 'categories'])
  assert.deepEqual(Array.from(h.sectionsFor('admin')), [
    'books',
    'authors',
    'categories',
    'reviews',
  ])
  assert.lengthOf(h.sectionsFor('reader'), 0)
  h.state.role = 'editor'
  h.state.moderating = { id: 1, action: 'hide' }
  h.document.querySelector('#moderation-reason').value = 'Motivo'
  await h.submitModeration({ preventDefault() {} })
  assert.lengthOf(h.requests, 0)
})

test('Moderação | exige motivo, envia hide/restore e mantém filtros na listagem', async ({
  assert,
}) => {
  const h = await harness()
  Object.assign(h.state, {
    role: 'support',
    token: 'token-sintetico',
    section: 'reviews',
    reviewBook: '4',
    reviewStatus: 'hidden',
    moderating: { id: 8, action: 'hide' },
  })
  await h.submitModeration({ preventDefault() {} })
  assert.lengthOf(h.requests, 0)
  h.document.querySelector('#moderation-reason').value = '  Conteúdo inadequado  '
  await h.submitModeration({ preventDefault() {} })
  assert.equal(h.requests[0].url, '/api/v1/reviews/8/hide')
  assert.equal(h.requests[0].headers.Authorization, 'Bearer token-sintetico')
  assert.equal(JSON.parse(h.requests[0].body).reason, 'Conteúdo inadequado')
  assert.include(h.requests[1].url, 'bookId=4')
  assert.include(h.requests[1].url, 'moderationStatus=hidden')
  h.state.moderating = { id: 8, action: 'restore' }
  await h.submitModeration({ preventDefault() {} })
  assert.equal(h.requests[2].url, '/api/v1/reviews/8/restore')
  assert.notProperty(h.requests[2], 'body')
})

test('Moderação | comentário e motivo são texto, sem executar HTML', async ({ assert }) => {
  const h = await harness()
  h.state.section = 'reviews'
  const html = h.rowContent({
    id: 1,
    bookId: 2,
    userId: 3,
    rating: 4,
    moderationStatus: 'hidden',
    comment: '<img src=x onerror=alert(1)>',
    hiddenReason: '<script>ataque</script>',
  })
  assert.notInclude(html, '<img')
  assert.notInclude(html, '<script>')
  assert.include(html, '&lt;img')
  assert.include(html, '&lt;script&gt;')
})
