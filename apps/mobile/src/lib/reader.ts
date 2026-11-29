import type { LibraryEntry } from './account'
import { apiBase, requestApi } from './api'

export type ReadingPosition = { position: string; percentage: number }
export type ReadingAccess = {
  url: string
  format: 'epub' | 'pdf'
  serverTime: string
  progress: ReadingPosition | null
}

type ReaderLaunch = {
  kind: 'open'
  file: string
  format: ReadingAccess['format']
  token: string
  position?: string
}

type ReaderEvent =
  | ({ kind: 'location' } & ReadingPosition)
  | { kind: 'error' | 'warning'; message: string }
  | { kind: 'session-expired' }

export type ReaderSurfaceProps = {
  uri: string
  launch: ReaderLaunch
  onEvent: (event: ReaderEvent) => void
}

const pendingProgress = new Map<string, Promise<unknown>>()

function progressKey(id: number, token: string) {
  return token + ':' + id
}

async function waitForProgress(id: number, token: string) {
  await pendingProgress.get(progressKey(id, token))?.catch(() => undefined)
}

export function libraryBookId(value: string | string[] | undefined) {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return undefined
  const id = Number(value)
  return id <= 2_147_483_647 ? id : undefined
}

export async function getLibraryBook(id: number, token: string, signal: AbortSignal) {
  await waitForProgress(id, token)
  const result = await requestApi<{ data: LibraryEntry }>('/library/' + id, { token, signal })
  return result.data
}

export async function getReadingAccess(id: number, token: string, signal: AbortSignal) {
  await waitForProgress(id, token)
  const result = await requestApi<{ data: ReadingAccess }>('/library/' + id + '/access', {
    method: 'POST', token, signal,
  })
  return result.data
}

export function saveReadingPosition(id: number, token: string, location: ReadingPosition, capturedAt: string) {
  const key = progressKey(id, token)
  const operation = requestApi<unknown>('/library/' + id + '/progress', {
    method: 'PUT',
    token,
    body: { ...location, capturedAt, lastDevice: 'mobile' },
  })
  pendingProgress.set(key, operation)
  const discard = () => {
    if (pendingProgress.get(key) === operation) pendingProgress.delete(key)
  }
  void operation.then(discard, discard)
  return operation
}

export function readerSurface(id: number, access: ReadingAccess, token: string) {
  const prefix = '/api/v1/library/' + id + '/file?'
  if (!access.url.startsWith(prefix) || !['epub', 'pdf'].includes(access.format)) {
    throw new Error('A API retornou um endereço de leitura inválido.')
  }
  const base = apiBase()
  const launch: ReaderLaunch = {
    kind: 'open',
    file: base + access.url,
    format: access.format,
    token,
    position: access.progress?.position,
  }
  return { uri: base + '/leitor/mobile', launch }
}

export function parseReaderEvent(payload: string): ReaderEvent | undefined {
  try {
    const event: unknown = JSON.parse(payload)
    if (!event || typeof event !== 'object' || !('kind' in event)) return undefined
    if (event.kind === 'session-expired') return { kind: event.kind }
    if (event.kind === 'location' && 'position' in event && 'percentage' in event &&
      typeof event.position === 'string' && event.position.trim() && event.position.length <= 2048 &&
      typeof event.percentage === 'number' && Number.isFinite(event.percentage) &&
      event.percentage >= 0 && event.percentage <= 100) {
      return { kind: 'location', position: event.position, percentage: event.percentage }
    }
    if ((event.kind === 'error' || event.kind === 'warning') && 'message' in event &&
      typeof event.message === 'string') {
      return { kind: event.kind, message: event.message.slice(0, 250) }
    }
  } catch {
    // Ignore messages outside the reading protocol.
  }
}
