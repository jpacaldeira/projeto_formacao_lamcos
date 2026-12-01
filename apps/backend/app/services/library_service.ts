import { createHash } from 'node:crypto'
import License from '#models/license'
import Book from '#models/book'
import drive from '@adonisjs/drive/services/main'
import router from '@adonisjs/core/services/router'
import { CommerceError } from '#exceptions/commerce_error'

export const EBOOK_SIGNATURE_PURPOSE = 'licensed-ebook'
export function fileVersion(path: string) {
  return createHash('sha256').update(path).digest('hex')
}

export default class LibraryService {
  static async access(userId: number, bookId: number) {
    const license = await License.query().where({ userId, bookId, status: 'active' }).first()
    if (!license)
      throw new CommerceError(
        'LIBRARY_BOOK_NOT_FOUND',
        'Livro não encontrado na sua biblioteca.',
        404
      )
    // Não filtrar status/deleted_at: a compra preserva o direito de leitura.
    const book = await Book.findOrFail(bookId)
    if (book.accessBlockReason)
      throw new CommerceError('BOOK_ACCESS_SUSPENDED', 'O acesso a este livro está suspenso.', 403)
    if (!book.ebookPath || !book.format || !(await drive.use('ebooks').exists(book.ebookPath)))
      throw new CommerceError('EBOOK_UNAVAILABLE', 'O arquivo do livro está indisponível.', 404)
    return { license, book }
  }
  static async signedAccess(userId: number, bookId: number) {
    const { license, book } = await this.access(userId, bookId)
    const url = router.urlBuilder.signedUrlFor(
      'library.file',
      { bookId },
      {
        expiresIn: '5min',
        purpose: EBOOK_SIGNATURE_PURPOSE,
        qs: {
          userId,
          licenseId: license.id,
          accessVersion: license.accessVersion,
          fileVersion: fileVersion(book.ebookPath!),
        },
      }
    )
    return {
      url,
      expiresIn: 300,
      format: book.format,
      pageCount: book.pageCount,
      serverTime: new Date().toISOString(),
    }
  }
}
