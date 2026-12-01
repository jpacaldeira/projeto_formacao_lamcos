import type { HttpContext } from '@adonisjs/core/http'
import AnnotationService from '#services/annotation_service'
import AnnotationTransformer from '#transformers/annotation_transformer'
import {
  annotationBookValidator,
  annotationIdValidator,
  createAnnotationValidator,
  updateAnnotationValidator,
  listAnnotationsValidator,
} from '#validators/annotation'
import { commerceError } from '#exceptions/commerce_error'

export default class AnnotationsController {
  async index({ params, request, auth, response, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const { bookId } = await annotationBookValidator.validate(params)
    const filters = await request.validateUsing(listAnnotationsValidator)
    try {
      const annotations = await AnnotationService.index(auth.getUserOrFail().id, bookId, filters)
      annotations.baseUrl(`/api/v1/library/${bookId}/annotations`)
      annotations.queryString({
        perPage: filters.perPage ?? 20,
        ...(filters.type ? { type: filters.type } : {}),
      })
      return serialize(AnnotationTransformer.paginate(annotations.all(), annotations.getMeta()))
    } catch (error) {
      return commerceError(response, error)
    }
  }

  async store({ params, request, auth, response, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const { bookId } = await annotationBookValidator.validate(params)
    const input = await request.validateUsing(createAnnotationValidator)
    try {
      const annotation = await AnnotationService.create(auth.getUserOrFail().id, bookId, input)
      return response.created(await serialize(AnnotationTransformer.transform(annotation)))
    } catch (error) {
      return commerceError(response, error)
    }
  }

  async show({ params, auth, response, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const { bookId, id } = await annotationIdValidator.validate(params)
    try {
      const annotation = await AnnotationService.show(auth.getUserOrFail().id, bookId, id)
      return serialize(AnnotationTransformer.transform(annotation))
    } catch (error) {
      return commerceError(response, error)
    }
  }

  async update({ params, request, auth, response, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const { bookId, id } = await annotationIdValidator.validate(params)
    const input = await request.validateUsing(updateAnnotationValidator)
    if (Object.keys(input).every((field) => field === 'capturedAt'))
      return response.unprocessableEntity({
        code: 'EMPTY_ANNOTATION_UPDATE',
        message: 'Envie ao menos um campo da marcação para alterar.',
      })
    try {
      const annotation = await AnnotationService.update(auth.getUserOrFail().id, bookId, id, input)
      return serialize(AnnotationTransformer.transform(annotation))
    } catch (error) {
      return commerceError(response, error)
    }
  }

  async destroy({ params, auth, response }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const { bookId, id } = await annotationIdValidator.validate(params)
    try {
      await AnnotationService.destroy(auth.getUserOrFail().id, bookId, id)
      return response.noContent()
    } catch (error) {
      return commerceError(response, error)
    }
  }
}
