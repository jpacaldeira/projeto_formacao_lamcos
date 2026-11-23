import type { HttpContext } from '@adonisjs/core/http'
import Category from '#models/category'
import CategoryService, { CategoryServiceError } from '#services/category_service'
import CategoryTransformer from '#transformers/category_transformer'
import {
  categoryIdValidator,
  createCategoryValidator,
  listCategoriesValidator,
  updateCategoryValidator,
} from '#validators/category'

const conflictMessages = {
  CATEGORY_NAME_CONFLICT: 'Já existe uma categoria com esse nome.',
  CATEGORY_SLUG_CONFLICT: 'Já existe uma categoria com esse slug.',
  CATEGORY_PARENT_INVALID:
    'A categoria pai precisa existir, ser diferente da categoria atual e ser uma raiz; a hierarquia aceita no máximo dois níveis.',
  CATEGORY_HAS_CHILDREN: 'Não é possível excluir uma categoria que ainda possui subcategorias.',
  CATEGORY_HAS_BOOKS: 'Não é possível excluir uma categoria vinculada a livros.',
}

export default class CategoriesController {
  async index({ request, serialize }: HttpContext) {
    const {
      page = 1,
      perPage = 20,
      search,
      rootOnly,
    } = await request.validateUsing(listCategoriesValidator)
    const query = Category.query()
      .orderBy('displayOrder', 'asc')
      .orderBy('name', 'asc')
      .orderBy('id', 'asc')

    if (rootOnly) query.whereNull('parent_id')
    if (search) {
      const escaped = search.replace(/[\\%_]/g, '\\$&')
      query.where((builder) => {
        builder.whereILike('name', `%${escaped}%`).orWhereILike('slug', `%${escaped}%`)
      })
    }

    const categories = await query.paginate(page, perPage)
    categories.baseUrl('/api/v1/categories')
    categories.queryString({
      perPage,
      ...(search ? { search } : {}),
      ...(rootOnly ? { rootOnly } : {}),
    })
    return serialize(CategoryTransformer.paginate(categories.all(), categories.getMeta()))
  }

  async store({ request, response, auth, serialize }: HttpContext) {
    const data = await request.validateUsing(createCategoryValidator)

    try {
      const category = await CategoryService.create(data, auth.getUserOrFail().id)
      return response.created(await serialize(CategoryTransformer.transform(category)))
    } catch (error) {
      return this.conflictResponse(response, error)
    }
  }

  async show({ params, response, serialize }: HttpContext) {
    const { id } = await categoryIdValidator.validate(params)
    const category = await Category.find(id)
    if (!category) return this.notFound(response)
    return serialize(CategoryTransformer.transform(category))
  }

  async update({ params, request, response, auth, serialize }: HttpContext) {
    const { id } = await categoryIdValidator.validate(params)
    const data = await request.validateUsing(updateCategoryValidator)
    if (Object.keys(data).length === 0) {
      return response.unprocessableEntity({
        code: 'EMPTY_CATEGORY_UPDATE',
        message: 'Envie pelo menos um campo de categoria para alterar.',
        fields: [],
      })
    }

    try {
      const category = await CategoryService.update(id, data, auth.getUserOrFail().id)
      if (!category) return this.notFound(response)
      return serialize(CategoryTransformer.transform(category))
    } catch (error) {
      return this.conflictResponse(response, error)
    }
  }

  async destroy({ params, response, auth }: HttpContext) {
    const { id } = await categoryIdValidator.validate(params)

    try {
      const deleted = await CategoryService.destroy(id, auth.getUserOrFail().id)
      if (!deleted) return this.notFound(response)
      return response.noContent()
    } catch (error) {
      return this.conflictResponse(response, error)
    }
  }

  private notFound(response: HttpContext['response']) {
    return response.notFound({ code: 'CATEGORY_NOT_FOUND', message: 'Categoria não encontrada.' })
  }

  private conflictResponse(response: HttpContext['response'], error: unknown) {
    if (!(error instanceof CategoryServiceError)) throw error
    return response.conflict({
      code: error.code,
      message: conflictMessages[error.code],
    })
  }
}
