import type { HttpContext } from '@adonisjs/core/http'
import { BaseTransformer } from '@adonisjs/core/transformers'
import drive from '@adonisjs/drive/services/main'
import License from '#models/license'
import Book from '#models/book'
import BookService from '#services/book_service'
import LibraryService, { fileVersion, EBOOK_SIGNATURE_PURPOSE } from '#services/library_service'
import { licenseResource } from '#transformers/license_transformer'
import { toBookResource } from '#transformers/book_transformer'
import { bookAccessValidator, listLibraryValidator } from '#validators/commerce'
import { CommerceError, commerceError } from '#exceptions/commerce_error'
import ReadingProgressService from '#services/reading_progress_service'

async function resources(licenses: License[]) {
  const books = licenses.length
    ? await Book.query().whereIn(
        'id',
        licenses.map((license) => license.bookId)
      )
    : []
  const relations = await BookService.relationIds(books.map((book) => book.id))
  return Promise.all(
    licenses.map(async (license) => {
      const book = books.find((candidate) => candidate.id === license.bookId)!
      return {
        ...licenseResource(license),
        book: await toBookResource(book, relations.get(book.id)!),
      }
    })
  )
}
class LibraryTransformer extends BaseTransformer<Awaited<ReturnType<typeof resources>>[number]> {
  toObject() {
    return this.resource
  }
}
function byteRange(header: string, total: number) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header)
  if (!match || (!match[1] && !match[2]) || total < 1) return null
  const left = match[1] ? Number(match[1]) : null
  const right = match[2] ? Number(match[2]) : null
  if (
    (left !== null && !Number.isSafeInteger(left)) ||
    (right !== null && !Number.isSafeInteger(right))
  )
    return null
  const start = left ?? Math.max(0, total - (right ?? 0))
  const end = left === null ? total - 1 : Math.min(right ?? total - 1, total - 1)
  if (start >= total || start > end || (left === null && !right)) return null
  return { start, end }
}

export default class LibraryController {
  async index({ auth, request, serialize }: HttpContext) {
    const { page = 1, perPage = 20 } = await request.validateUsing(listLibraryValidator)
    const licenses = await License.query()
      .where('user_id', auth.getUserOrFail().id)
      .where('status', 'active')
      .orderBy('id', 'desc')
      .paginate(page, perPage)
    licenses.baseUrl('/api/v1/library')
    licenses.queryString({ perPage })
    return serialize(
      LibraryTransformer.paginate(await resources(licenses.all()), licenses.getMeta())
    )
  }
  async show({ auth, params, response, serialize }: HttpContext) {
    const { bookId } = await bookAccessValidator.validate(params)
    const license = await License.query()
      .where({ userId: auth.getUserOrFail().id, bookId, status: 'active' })
      .first()
    if (!license)
      return response.notFound({
        code: 'LIBRARY_BOOK_NOT_FOUND',
        message: 'Livro não encontrado na sua biblioteca.',
      })
    const result = await resources([license])
    return serialize(LibraryTransformer.transform(result[0]))
  }
  async access({ auth, params, response }: HttpContext) {
    const { bookId } = await bookAccessValidator.validate(params)
    try {
      const userId = auth.getUserOrFail().id
      const access = await LibraryService.signedAccess(userId, bookId)
      const progress = await ReadingProgressService.show(userId, bookId)
      return {
        data: {
          ...access,
          progress: progress
            ? {
                position: progress.position,
                percentage: Number(progress.percentage),
                lastDevice: progress.lastDevice,
                updatedAt: progress.updatedAt.toUTC().toISO(),
              }
            : null,
        },
      }
    } catch (error) {
      return commerceError(response, error)
    }
  }
  async file({ auth, params, request, response }: HttpContext) {
    response
      .header('Cache-Control', 'private, no-store')
      .header('X-Content-Type-Options', 'nosniff')
    if (
      !request.hasValidSignature(EBOOK_SIGNATURE_PURPOSE) ||
      String(request.input('userId')) !== String(auth.getUserOrFail().id)
    )
      return this.denied(response)
    const { bookId } = await bookAccessValidator.validate(params)
    let access
    try {
      access = await LibraryService.access(auth.getUserOrFail().id, bookId)
    } catch (error) {
      if (error instanceof CommerceError) return this.denied(response)
      throw error
    }
    const { license, book } = access
    if (
      String(request.input('licenseId')) !== String(license.id) ||
      String(request.input('accessVersion')) !== String(license.accessVersion) ||
      request.input('fileVersion') !== fileVersion(book.ebookPath!)
    )
      return this.denied(response)
    const disk = drive.use('ebooks')
    try {
      const metadata = await disk.getMetaData(book.ebookPath!)
      const total = metadata.contentLength
      const header = request.header('range')
      const range = header ? byteRange(header, total) : undefined
      response.header('Accept-Ranges', 'bytes')
      if (range === null)
        return response.status(416).header('Content-Range', `bytes */${total}`).send('')
      const stream =
        request.method() === 'HEAD'
          ? null
          : await disk.getStream(book.ebookPath!, range ? { range } : undefined)
      response.header(
        'Content-Type',
        book.format === 'pdf' ? 'application/pdf' : 'application/epub+zip'
      )
      response.header(
        'Content-Disposition',
        `attachment; filename="livro-${book.id}.${book.format}"`
      )
      response.header('Content-Length', String(range ? range.end - range.start + 1 : total))
      if (range)
        response.status(206).header('Content-Range', `bytes ${range.start}-${range.end}/${total}`)
      return stream ? response.stream(stream) : response.send(null)
    } catch {
      return response.notFound({
        code: 'EBOOK_UNAVAILABLE',
        message: 'O arquivo do livro está indisponível.',
      })
    }
  }
  private denied(response: HttpContext['response']) {
    return response.forbidden({
      code: 'EBOOK_ACCESS_DENIED',
      message: 'Link inválido, expirado ou licença indisponível.',
    })
  }
}
