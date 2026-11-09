import type { HttpContext } from '@adonisjs/core/http'
import ReadingProgressService from '#services/reading_progress_service'
import ReadingProgressTransformer from '#transformers/reading_progress_transformer'
import {
  readingProgressBookValidator,
  saveReadingProgressValidator,
} from '#validators/reading_progress'
import { commerceError } from '#exceptions/commerce_error'

export default class ReadingProgressController {
  async show({ params, auth, response, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const { bookId } = await readingProgressBookValidator.validate(params)
    try {
      const progress = await ReadingProgressService.show(auth.getUserOrFail().id, bookId)
      return progress ? serialize(ReadingProgressTransformer.transform(progress)) : { data: null }
    } catch (error) {
      return commerceError(response, error)
    }
  }

  async save({ params, request, auth, response, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const { bookId } = await readingProgressBookValidator.validate(params)
    const input = await request.validateUsing(saveReadingProgressValidator)
    try {
      const progress = await ReadingProgressService.save(auth.getUserOrFail().id, bookId, input)
      return serialize(ReadingProgressTransformer.transform(progress))
    } catch (error) {
      return commerceError(response, error)
    }
  }
}
