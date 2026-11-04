import type { HttpContext } from '@adonisjs/core/http'
import { randomUUID } from 'node:crypto'
import Author from '#models/author'
import AuthorService from '#services/author_service'
import AuthorTransformer from '#transformers/author_transformer'
import {
  authorIdValidator,
  authorPhotoValidator,
  createAuthorValidator,
  listAuthorsValidator,
  updateAuthorValidator,
} from '#validators/author'
import drive from '@adonisjs/drive/services/main'

export default class AuthorsController {
  /**
   * Display a list of resource
   */
  async index({ request, serialize }: HttpContext) {
    const { page = 1, perPage = 20, search } = await request.validateUsing(listAuthorsValidator)
    const query = Author.query().orderBy('name', 'asc').orderBy('id', 'asc')

    if (search) {
      const escaped = search.replace(/[\\%_]/g, '\\$&')
      query.whereILike('name', `%${escaped}%`)
    }

    const authors = await query.paginate(page, perPage)
    authors.baseUrl('/api/v1/authors')
    authors.queryString({ perPage, ...(search ? { search } : {}) })
    return serialize(AuthorTransformer.paginate(authors.all(), authors.getMeta()))
  }

  /**
   * Handle form submission for the create action
   */
  async store({ request, response, auth, serialize }: HttpContext) {
    const data = await request.validateUsing(createAuthorValidator)
    const author = await AuthorService.create(data, auth.getUserOrFail().id)
    return response.created({
      ...(await serialize(AuthorTransformer.transform(author))),
      warnings: await AuthorService.duplicateWarnings(author),
    })
  }

  /**
   * Show individual record
   */
  async show({ params, response, serialize }: HttpContext) {
    const { id } = await authorIdValidator.validate(params)
    const author = await Author.find(id)
    if (!author) return this.notFound(response)
    return serialize(AuthorTransformer.transform(author))
  }

  /**
   * Handle form submission for the edit action
   */
  async update({ params, request, response, auth, serialize }: HttpContext) {
    const { id } = await authorIdValidator.validate(params)
    const data = await request.validateUsing(updateAuthorValidator)
    if (Object.keys(data).length === 0) {
      return response.unprocessableEntity({
        code: 'EMPTY_AUTHOR_UPDATE',
        message: 'Envie pelo menos um campo de autor para alterar.',
        fields: [],
      })
    }

    const author = await AuthorService.update(id, data, auth.getUserOrFail().id)
    if (!author) return this.notFound(response)
    return {
      ...(await serialize(AuthorTransformer.transform(author))),
      warnings: await AuthorService.duplicateWarnings(author),
    }
  }

  /**
   * Delete record
   */
  async destroy({ params, response, auth, logger }: HttpContext) {
    const { id } = await authorIdValidator.validate(params)
    try {
      const result = await AuthorService.destroy(id, auth.getUserOrFail().id)
      if (!result) return this.notFound(response)
      await this.deletePhoto(result.photoPath, logger)
      return response.noContent()
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error.code === '23503' || error.code === '23001')
      ) {
        return response.conflict({
          code: 'AUTHOR_HAS_BOOKS',
          message: 'Não é possível excluir um autor vinculado a livros.',
        })
      }
      throw error
    }
  }

  async photo({ params, request, response, auth, serialize, logger }: HttpContext) {
    const { id } = await authorIdValidator.validate(params)
    if (!(await Author.find(id))) return this.notFound(response)

    const { photo } = await request.validateUsing(authorPhotoValidator)
    const key = `${randomUUID()}.${photo.extname}`
    let result: Awaited<ReturnType<typeof AuthorService.updatePhoto>>

    try {
      await photo.moveToDisk(key, 'authors')
      result = await AuthorService.updatePhoto(id, key, auth.getUserOrFail().id)
    } catch (error) {
      await this.deletePhoto(key, logger)
      throw error
    }

    if (!result) {
      await this.deletePhoto(key, logger)
      return this.notFound(response)
    }

    await this.deletePhoto(result.previousPhotoPath, logger)
    return serialize(AuthorTransformer.transform(result.author))
  }

  async removePhoto({ params, response, auth, logger }: HttpContext) {
    const { id } = await authorIdValidator.validate(params)
    const result = await AuthorService.updatePhoto(id, null, auth.getUserOrFail().id)
    if (!result) return this.notFound(response)
    await this.deletePhoto(result.previousPhotoPath, logger)
    return response.noContent()
  }

  private notFound(response: HttpContext['response']) {
    return response.notFound({ code: 'AUTHOR_NOT_FOUND', message: 'Autor não encontrado.' })
  }

  private async deletePhoto(key: string | null, logger: HttpContext['logger']) {
    if (!key) return
    try {
      await drive.use('authors').delete(key)
    } catch (error) {
      // A alteração no banco já foi confirmada; uma falha de limpeza não deve desfazê-la.
      logger.warn({ err: error, key }, 'Não foi possível remover uma foto antiga de autor.')
    }
  }
}
