import { test } from '@japa/runner'

test('Leitor | entrega página e assets sem expor os recursos pessoais', async ({
  client,
  assert,
}) => {
  const page = await client.get('/leitor')
  page.assertStatus(200)
  assert.include(page.header('content-type'), 'text/html')
  assert.include(page.text(), 'id="signup-form"')
  assert.include(page.text(), 'id="workspace" hidden')
  const script = await client.get('/leitor/app.js')
  script.assertStatus(200)
  assert.include(script.header('content-type'), 'javascript')
  const styles = await client.get('/leitor/styles.css')
  styles.assertStatus(200)
  assert.include(styles.header('content-type'), 'text/css')
  for (const asset of ['fflate.js', 'epub-reader.js']) {
    const scriptAsset = await client.get(`/leitor/${asset}`)
    scriptAsset.assertStatus(200)
    assert.include(scriptAsset.header('content-type'), 'javascript')
  }
  for (const asset of [
    'reader-engine.js',
    'epub.min.js',
    'jszip.min.js',
    'pdf.mjs',
    'pdf.worker.mjs',
  ]) {
    const library = await client.get(`/leitor/engine/${asset}`)
    library.assertStatus(200)
    assert.include(library.header('content-type'), 'javascript')
  }
  const invalidAsset = await client.get('/leitor/engine/unknown.js')
  invalidAsset.assertStatus(404)
  for (const path of [
    'library',
    'orders',
    'library/1/progress',
    'library/1/annotations',
    'library/1/review',
  ]) {
    const personal = await client.get(`/api/v1/${path}`)
    personal.assertStatus(401)
  }
})
