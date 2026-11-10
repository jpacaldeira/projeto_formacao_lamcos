import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import { test } from '@japa/runner'

test('Leitura PDF | usa URL e Bearer, retoma página salva e informa progresso ao navegar', async ({
  assert,
}) => {
  const source = await readFile(
    new URL('../../public/leitor/reader-engine.js', import.meta.url),
    'utf8'
  )
  const context: any = {}
  runInNewContext(source, context)
  const locations: any[] = []
  let request: any
  let destroyed = false
  const library = {
    GlobalWorkerOptions: {},
    getDocument(options: any) {
      request = options
      return {
        promise: Promise.resolve({
          numPages: 3,
          getPage: async () => ({
            getViewport: ({ scale }: any) => ({ width: 600 * scale, height: 800 * scale }),
            render: () => ({ promise: Promise.resolve() }),
          }),
        }),
        destroy: () => {
          destroyed = true
        },
      }
    },
  }
  const engine = await context.OrelhaReader.open({
    format: 'pdf',
    url: 'http://localhost/api/v1/library/1/file?signature=sintetica',
    headers: { Authorization: 'Bearer teste' },
    position: '2',
    pdfLibrary: library,
    host: { clientWidth: 800 },
    canvas: { style: {}, getContext: () => ({}) },
    onLocation: (position: any) => locations.push(position),
  })
  assert.equal(request.url, 'http://localhost/api/v1/library/1/file?signature=sintetica')
  assert.equal(request.httpHeaders.Authorization, 'Bearer teste')
  assert.isFalse(request.isEvalSupported)
  assert.equal(locations[0].position, '2')
  assert.equal(locations[0].percentage, 66.67)
  await engine.next()
  assert.equal(locations[1].position, '3')
  assert.isTrue(locations[1].atEnd)
  await engine.go(999)
  assert.equal(locations[2].position, '3')
  engine.destroy()
  assert.isTrue(destroyed)
})
