import { expect, test } from '@playwright/test'
import { NextRequest } from 'next/server'
import { POST } from '../src/app/api/backend/[...path]/route'

const origin = 'https://orelha-teste-3000.app.github.dev'
const path = '/api/backend/auth/login'
const local = 'http://localhost:3000'

test('login aceita a URL do Codespace atual e rejeita requisições de outros sites', async () => {
  const env = {
    CODESPACES: 'true',
    CODESPACE_NAME: 'orelha-teste',
    GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: 'app.github.dev',
    PORT: '3000',
    API_BASE_URL: 'http://127.0.0.1:3333',
  }
  const previousEnv = Object.keys(env).map((key) => [key, process.env[key]] as const)
  const originalFetch = globalThis.fetch
  const forwarded: string[] = []
  Object.assign(process.env, env)
  globalThis.fetch = async (target) => {
    forwarded.push(String(target))
    return Response.json({ data: { token: 'fixture-only', user: { id: 1 } } })
  }
  const login = (requestOrigin: string | null, site: string, webRequest = false) => {
    const headers = new Headers({
      host: 'localhost:3000',
      'x-forwarded-host': 'localhost:3000',
      'x-forwarded-proto': 'http',
      'sec-fetch-site': site,
    })
    if (requestOrigin !== null) headers.set('origin', requestOrigin)
    if (webRequest) headers.set('x-orelha-request', '1')
    return POST(new NextRequest(local + path, { method: 'POST', headers, body: '{}' }), {
      params: Promise.resolve({ path: ['auth', 'login'] }),
    })
  }
  try {
    expect((await login(local, 'same-origin')).status).toBe(200)
    const response = await login(origin, 'same-origin')
    expect(response.status).toBe(200)
    expect(response.cookies.get('orelha_access')).toMatchObject({ httpOnly: true, secure: true })
    expect(await response.json()).toEqual({ data: { user: { id: 1 } } })

    expect((await login('https://outro-3000.app.github.dev', 'same-site')).status).toBe(403)
    expect((await login(origin, 'cross-site')).status).toBe(403)
    expect((await login(origin.replace('https:', 'http:'), 'same-origin')).status).toBe(403)
    expect((await login(null, 'same-origin')).status).toBe(403)
    expect((await login('https://outro-3000.app.github.dev', 'same-site', true)).status).toBe(403)
    expect((await login('https://outro.example', 'cross-site', true)).status).toBe(403)
    expect((await login('https://web.example', 'same-origin', true)).status).toBe(200)
    expect(forwarded).toEqual(Array(3).fill('http://127.0.0.1:3333/api/v1/auth/login'))
  } finally {
    globalThis.fetch = originalFetch
    for (const [key, value] of previousEnv) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})
