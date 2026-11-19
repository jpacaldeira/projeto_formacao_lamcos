export const accessCookie = 'orelha_access'

export function backendUrl(path: string) {
  return new URL(path, process.env.API_BASE_URL ?? 'http://127.0.0.1:3333')
}
