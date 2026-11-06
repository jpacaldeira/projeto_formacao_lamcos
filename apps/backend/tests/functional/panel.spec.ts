import { test } from '@japa/runner'

test.group('Painel | entrega HTTP', () => {
  test('serve a tela e seus arquivos sem exigir token', async ({ client, assert }) => {
    const page = await client.get('/painel')
    page.assertStatus(200)
    assert.include(page.header('content-type'), 'text/html')
    assert.include(page.text(), 'id="login-form"')

    const script = await client.get('/painel/app.js')
    script.assertStatus(200)
    assert.include(script.header('content-type'), 'javascript')
    assert.include(script.text(), '/api/v1/')

    const styles = await client.get('/painel/styles.css')
    styles.assertStatus(200)
    assert.include(styles.header('content-type'), 'text/css')
    assert.include(styles.text(), '.login-view')
  })

  test('a tela pública não abre os CRUDs sem autenticação nem altera a raiz', async ({
    client,
  }) => {
    for (const resource of ['books', 'authors', 'categories']) {
      const response = await client.get(`/api/v1/${resource}`)
      response.assertStatus(401)
    }
    const home = await client.get('/')
    home.assertBody({ hello: 'world' })
  })
})
