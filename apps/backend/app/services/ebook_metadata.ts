import { readFile } from 'node:fs/promises'
import path from 'node:path/posix'
import { DOMParser } from '@xmldom/xmldom'
import { unzipSync } from 'fflate'

type EbookFormat = 'epub' | 'pdf'

export type EbookMetadata = {
  format: EbookFormat
  pageCount?: number
  title?: string
  authors?: string[]
  language?: string
  publisher?: string
  publicationYear?: number
  isbn?: string
}

const dc = 'http://purl.org/dc/elements/1.1/'
const epub = 'http://www.idpf.org/2007/ops'
const maxXmlBytes = 1024 * 1024

function field(value: unknown, limit: number) {
  if (typeof value !== 'string') return undefined
  const text = value.replace(/\s+/g, ' ').trim()
  return text.length > 0 && text.length <= limit ? text : undefined
}

function pageCount(value: unknown) {
  const count = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value
  return typeof count === 'number' && Number.isInteger(count) && count > 0 && count <= 2_147_483_647
    ? count
    : undefined
}

function isbn(value: string) {
  const match = /^(?:urn:isbn:|isbn\s*:?\s*)?([0-9\s-]+[0-9X])$/i.exec(value.trim())
  const digits = match?.[1].replace(/[\s-]/g, '').toUpperCase()
  if (!digits) return undefined
  if (/^\d{9}[\dX]$/.test(digits)) {
    const sum = [...digits].reduce(
      (total, digit, index) => total + (digit === 'X' ? 10 : Number(digit)) * (10 - index),
      0
    )
    return sum % 11 === 0 ? digits : undefined
  }
  if (/^97[89]\d{10}$/.test(digits)) {
    const sum = [...digits].reduce(
      (total, digit, index) => total + Number(digit) * (index % 2 ? 3 : 1),
      0
    )
    if (sum % 10 === 0) return digits
  }
  return undefined
}

function xmlEntry(bytes: Uint8Array, name: string) {
  if (!name || name.startsWith('/') || name.startsWith('../') || name.includes('\\'))
    return undefined
  const entries = unzipSync(bytes, {
    filter: (entry) =>
      entry.name === name && entry.size <= maxXmlBytes && entry.originalSize <= maxXmlBytes,
  })
  const data = Object.hasOwn(entries, name) ? entries[name] : undefined
  if (!data || data.byteLength > maxXmlBytes) return undefined
  return new DOMParser({
    onError: (level, message) => {
      if (level !== 'warning') throw new Error(message)
    },
  }).parseFromString(new TextDecoder().decode(data), 'application/xml')
}

function readEpub(bytes: Uint8Array): EbookMetadata {
  const container = xmlEntry(bytes, 'META-INF/container.xml')
  const root = container?.getElementsByTagNameNS('*', 'rootfile').item(0)
  const packagePath = root?.getAttribute('full-path')
  const opf = packagePath ? xmlEntry(bytes, packagePath) : undefined
  if (!opf || !packagePath) return { format: 'epub' }
  const values = (name: string) =>
    Array.from(
      opf.getElementsByTagNameNS(dc, name),
      (node) => node.textContent?.trim() ?? ''
    ).filter(Boolean)
  const metas = Array.from(opf.getElementsByTagNameNS('*', 'meta'))
  const rendition = metas
    .find((node) => node.getAttribute('property') === 'rendition:layout')
    ?.textContent?.trim()
  let count = metas.map((node) => {
    if (node.getAttribute('property') === 'schema:numberOfPages')
      return pageCount(node.textContent?.trim())
    if (node.getAttribute('name') === 'schema:numberOfPages')
      return pageCount(node.getAttribute('content')?.trim())
    return undefined
  }).find((value) => value !== undefined)
  if (!count && rendition === 'pre-paginated') {
    const items = Array.from(opf.getElementsByTagNameNS('*', 'itemref')).filter(
      (node) => node.getAttribute('linear') !== 'no'
    )
    if (
      items.every(
        (node) =>
          !node.getAttribute('properties')?.split(/\s+/).includes('rendition:layout-reflowable')
      )
    )
      count = pageCount(items.length)
  }
  if (!count) {
    const items = Array.from(opf.getElementsByTagNameNS('*', 'item'))
    const nav = items.find((node) => node.getAttribute('properties')?.split(/\s+/).includes('nav'))
    const ncx = items.find((node) => node.getAttribute('media-type') === 'application/x-dtbncx+xml')
    for (const navigation of [nav, ncx]) {
      const href = navigation?.getAttribute('href')
      if (!href || /^(?:[a-z][a-z\d+.-]*:|\/)/i.test(href)) continue
      let doc: ReturnType<typeof xmlEntry>
      try {
        doc = xmlEntry(
          bytes,
          path.join(path.dirname(packagePath), decodeURIComponent(href.split('#')[0]))
        )
      } catch {
        // Se a navegação estiver ilegível, os campos válidos do OPF ainda servem como sugestões.
      }
      if (navigation === nav) {
        const list = Array.from(doc?.getElementsByTagNameNS('*', 'nav') ?? []).find((node) =>
          (node.getAttributeNS(epub, 'type') || node.getAttribute('epub:type'))
            ?.split(/\s+/)
            .includes('page-list')
        )
        count = pageCount(list?.getElementsByTagNameNS('*', 'a').length)
      } else {
        const list = doc?.getElementsByTagNameNS('*', 'pageList').item(0)
        const declared = Array.from(doc?.getElementsByTagNameNS('*', 'meta') ?? [])
          .find((node) => node.getAttribute('name') === 'dtb:totalPageCount')
        count = pageCount(list?.getElementsByTagNameNS('*', 'pageTarget').length)
          ?? pageCount(declared?.getAttribute('content')?.trim())
      }
      if (count) break
    }
  }
  const authors = values('creator')
    .map((name) => field(name, 255))
    .filter((name) => name !== undefined)
  const year = values('date')[0]?.match(/^(\d{4})(?:$|-)/)?.[1]
  return {
    format: 'epub',
    pageCount: count,
    title: field(values('title')[0], 255),
    authors: authors.length ? authors : undefined,
    language: field(values('language')[0], 10),
    publisher: field(values('publisher')[0], 255),
    publicationYear: pageCount(year),
    isbn: values('identifier').map(isbn).find(Boolean),
  }
}

async function readPdf(bytes: Uint8Array): Promise<EbookMetadata> {
  const modulePath = 'pdfjs-dist/legacy/build/pdf.mjs'
  const pdf = (await import(modulePath)) as typeof import('pdfjs-dist')
  const task = pdf.getDocument({ data: bytes, useWasm: false, disableFontFace: true, verbosity: 0 })
  try {
    const document = await task.promise
    const count = pageCount(document.numPages)
    const properties = await document.getMetadata().catch(() => undefined)
    const info = properties?.info as { Title?: unknown; Author?: unknown } | undefined
    const xmp = (name: string, limit: number) => {
      const value: unknown = properties?.metadata?.get('dc:' + name)
      return field(Array.isArray(value) ? value[0] : value, limit)
    }
    const author = field(info?.Author, 255) ?? xmp('creator', 255)
    const identifier = xmp('identifier', 60)
    return {
      format: 'pdf',
      pageCount: count,
      title: field(info?.Title, 255) ?? xmp('title', 255),
      authors: author ? [author] : undefined,
      language: xmp('language', 10),
      publisher: xmp('publisher', 255),
      isbn: identifier ? isbn(identifier) : undefined,
    }
  } finally {
    await task.destroy()
  }
}

/** Extracts suggestions from the uploaded file without saving it or loading external resources. */
export async function inspectEbook(filePath: string, format: EbookFormat): Promise<EbookMetadata> {
  try {
    const bytes = new Uint8Array(await readFile(filePath))
    return format === 'pdf' ? await readPdf(bytes) : readEpub(bytes)
  } catch {
    // Unsupported or encrypted editions can still follow the existing manual metadata flow.
    return { format }
  }
}
