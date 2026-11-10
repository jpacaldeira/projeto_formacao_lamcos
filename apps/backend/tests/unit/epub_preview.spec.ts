import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import { test } from '@japa/runner'

async function harness() {
  const context: any = { URL, TextDecoder, Uint8Array, Uint16Array, Uint32Array, Int32Array }
  for (const path of ['vendor/fflate-0.8.2.js', 'epub-reader.js']) {
    runInNewContext(
      await readFile(new URL(`../../public/leitor/${path}`, import.meta.url), 'utf8'),
      context
    )
  }
  return context
}

test('EPUB | não resolve capítulo em outra origem e decodifica caminhos locais', async ({
  assert,
}) => {
  const h = await harness()
  assert.equal(
    h.OrelhaEpub.resolvePath('OEBPS/package.opf', 'text/cap%20um.xhtml'),
    'OEBPS/text/cap um.xhtml'
  )
  assert.throws(() =>
    h.OrelhaEpub.resolvePath('OEBPS/package.opf', 'https://externo.test/cap.xhtml')
  )
  assert.throws(() => h.OrelhaEpub.resolvePath('OEBPS/package.opf', '//externo.test/cap.xhtml'))
})

test('EPUB | limita descompressão de texto e não extrai imagens ou scripts', async ({ assert }) => {
  const h = await harness()
  const zip = h.fflate.zipSync({
    'capitulo.xhtml': h.fflate.strToU8('<html><body>Texto</body></html>'),
    'imagem.png': new Uint8Array(10),
    'script.js': h.fflate.strToU8('alert(1)'),
  })
  const files = h.OrelhaEpub.unpack(zip)
  assert.deepEqual(Object.keys(files), ['capitulo.xhtml'])
  const oversized = h.fflate.zipSync({ 'grande.xhtml': new Uint8Array(2 * 1024 * 1024 + 1) })
  assert.throws(
    () => h.OrelhaEpub.unpack(oversized),
    'O texto do EPUB excede o limite da prévia. Use o download.'
  )
})

test('EPUB | tamanho original falsificado não contorna o limite de texto', async ({ assert }) => {
  const h = await harness()
  const zip: Uint8Array = h.fflate.zipSync({
    'grande.xhtml': [new Uint8Array(2 * 1024 * 1024 + 1), { level: 0 }],
  })
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength)
  for (let offset = 0; offset < zip.length - 46; offset++) {
    if (view.getUint32(offset, true) === 0x02014b50) {
      view.setUint32(offset + 24, 1, true)
      break
    }
  }
  assert.throws(() => h.OrelhaEpub.unpack(zip))
})

test('EPUB | spine não multiplica capítulos indefinidamente', async ({ assert }) => {
  const h = await harness()
  h.DOMParser = class {
    parseFromString(source: string) {
      return {
        getElementsByTagName: () => [],
        getElementsByTagNameNS: (_ns: string, name: string) => {
          if (name === 'rootfile') return [{ getAttribute: () => 'package.opf' }]
          if (source === 'package' && name === 'itemref')
            return new Array(1001).fill({ getAttribute: () => 'cap' })
          return []
        },
      }
    }
  }
  const zip = h.fflate.zipSync({
    'META-INF/container.xml': h.fflate.strToU8('container'),
    'package.opf': h.fflate.strToU8('package'),
  })
  assert.throws(
    () => h.OrelhaEpub.chapters(zip),
    'O EPUB tem capítulos demais para a prévia simples.'
  )
})
