import { randomUUID } from 'node:crypto'
import { open, rm } from 'node:fs/promises'
import { extname } from 'node:path'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import type { HttpContext } from '@adonisjs/core/http'
import drive from '@adonisjs/drive/services/main'
import { ebookMaxSizeMb } from '#config/uploads'
import { CommerceError, commerceError } from '#exceptions/commerce_error'
import Book from '#models/book'
import AuthorService from '#services/author_service'
import { inspectEbook } from '#services/ebook_metadata'
import BookService, { BookPublicationError } from '#services/book_service'
import BookTransformer, { toBookResource } from '#transformers/book_transformer'
import { bookIdValidator, bookCoverValidator, bookEbookValidator } from '#validators/book'

type MediaKind = 'cover' | 'ebook'
const disks = { cover: 'bookCovers', ebook: 'ebooks' } as const

// Leitura limitada: verifica assinatura e extensão sem extrair ou executar o documento.
async function fileExtension(file: MultipartFile, kind: MediaKind) {
  if (!file.tmpPath) return null
  const handle = await open(file.tmpPath, 'r')
  const header = Buffer.alloc(96)
  let length: number
  try {
    const result = await handle.read(header, 0, header.length, 0)
    length = result.bytesRead
  } finally {
    await handle.close()
  }
  const bytes = header.subarray(0, length)
  const extension = extname(file.clientName).slice(1).toLowerCase()
  if (kind === 'cover') {
    if (extension === 'png' && bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')))
      return 'png'
    if (
      ['jpg', 'jpeg'].includes(extension) &&
      bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))
    )
      return 'jpg'
    if (
      extension === 'webp' &&
      bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP'
    )
      return 'webp'
  } else {
    if (extension === 'pdf' && bytes.toString('ascii', 0, 5) === '%PDF-') return 'pdf'
    if (
      extension === 'epub' &&
      bytes.length >= 58 &&
      bytes.readUInt32LE(0) === 0x04034b50 &&
      bytes.readUInt16LE(8) === 0 &&
      bytes.readUInt16LE(26) === 8 &&
      bytes.readUInt16LE(28) === 0 &&
      bytes.toString('ascii', 30, 58) === 'mimetypeapplication/epub+zip'
    )
      return 'epub'
  }
  return null
}

export default class BookMediaController {
  limits() {
    return { data: { ebookMaxSizeMb } }
  }

  async metadata(ctx: HttpContext) {
    const files = Object.values(ctx.request.allFiles()).flat()
    try {
      const { ebook } = await ctx.request.validateUsing(bookEbookValidator)
      const format = await fileExtension(ebook, 'ebook')
      if (!ebook.tmpPath || (format !== 'epub' && format !== 'pdf')) return this.invalidFile(ctx)
      const metadata = await inspectEbook(ebook.tmpPath, format)
      const authors = await AuthorService.matchNames(metadata.authors ?? [])
      return { data: { ...metadata, ...authors } }
    } finally {
      for (const file of files) {
        if (!file.tmpPath) continue
        await rm(file.tmpPath, { force: true }).catch((error: unknown) => {
          ctx.logger.warn({ err: error }, 'Falha ao remover o arquivo temporário da análise.')
        })
      }
    }
  }

  cover(ctx: HttpContext) {
    return this.upload(ctx, 'cover')
  }
  ebook(ctx: HttpContext) {
    return this.upload(ctx, 'ebook')
  }
  removeCover(ctx: HttpContext) {
    return this.remove(ctx, 'cover')
  }
  removeEbook(ctx: HttpContext) {
    return this.remove(ctx, 'ebook')
  }

  private async upload(ctx: HttpContext, kind: MediaKind) {
    const { id } = await bookIdValidator.validate(ctx.params)
    const exists = await Book.query().where('id', id).whereNull('deleted_at').first()
    if (!exists) return this.notFound(ctx)
    let file: MultipartFile
    if (kind === 'cover') {
      const data = await ctx.request.validateUsing(bookCoverValidator)
      file = data.cover
    } else {
      const data = await ctx.request.validateUsing(bookEbookValidator)
      file = data.ebook
    }
    const extension = await fileExtension(file, kind)
    if (!extension || !file.tmpPath) return this.invalidFile(ctx)
    const format = extension === 'pdf' || extension === 'epub' ? extension : null
    const metadata = format ? await inspectEbook(file.tmpPath, format) : null
    const key = `${randomUUID()}.${extension}`
    let result
    try {
      await file.moveToDisk(key, disks[kind], { contentLength: file.size })
      result = await BookService.replaceMedia(
        id,
        kind,
        key,
        format,
        ctx.auth.getUserOrFail().id,
        metadata?.pageCount
      )
    } catch (error) {
      await this.cleanup(kind, key, ctx.logger)
      return this.handleError(ctx, error)
    }
    if (!result) {
      await this.cleanup(kind, key, ctx.logger)
      return this.notFound(ctx)
    }
    await this.cleanup(kind, result.previousPath, ctx.logger)
    return this.resource(ctx, result.book)
  }

  private async remove(ctx: HttpContext, kind: MediaKind) {
    const { id } = await bookIdValidator.validate(ctx.params)
    try {
      const result = await BookService.replaceMedia(
        id,
        kind,
        null,
        null,
        ctx.auth.getUserOrFail().id
      )
      if (!result) return this.notFound(ctx)
      await this.cleanup(kind, result.previousPath, ctx.logger)
      return this.resource(ctx, result.book)
    } catch (error) {
      return this.handleError(ctx, error)
    }
  }

  private async resource(ctx: HttpContext, book: Book) {
    const relationMap = await BookService.relationIds([book.id])
    const relations = relationMap.get(book.id)!
    return ctx.serialize(BookTransformer.transform(await toBookResource(book, relations)))
  }

  private handleError(ctx: HttpContext, error: unknown) {
    if (error instanceof CommerceError) return commerceError(ctx.response, error)
    if (error instanceof BookPublicationError)
      return ctx.response.unprocessableEntity({
        code: error.code,
        message:
          'Mude o status para rascunho ou indisponível antes de remover arquivos de um livro publicado.',
        fields: error.missingFields.map((field) => ({ field, rule: 'requiredForPublication' })),
      })
    throw error
  }

  private invalidFile(ctx: HttpContext) {
    return ctx.response.unprocessableEntity({
      code: 'INVALID_BOOK_FILE',
      message: 'O conteúdo do arquivo não corresponde a um dos formatos permitidos.',
    })
  }

  private notFound(ctx: HttpContext) {
    return ctx.response.notFound({ code: 'BOOK_NOT_FOUND', message: 'Livro não encontrado.' })
  }

  private async cleanup(kind: MediaKind, key: string | null, logger: HttpContext['logger']) {
    if (!key) return
    try {
      await drive.use(disks[kind]).delete(key)
    } catch (error) {
      logger.warn({ err: error, key, kind }, 'Falha na limpeza de arquivo de livro.')
    }
  }
}
