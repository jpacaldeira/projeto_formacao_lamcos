import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import UserService from '#services/user_service'
import UserTransformer from '#transformers/user_transformer'
import {
  createUserValidator,
  updateUserValidator,
  listUsersValidator,
  userIdValidator,
} from '#validators/user_management'

export default class UsersController {
  async index({ request, response, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const filters = await request.validateUsing(listUsersValidator)
    const query = User.query().orderBy('id', 'desc')
    if (filters.role) query.where('role', filters.role)
    if (filters.isActive !== undefined) query.where('is_active', filters.isActive)
    if (filters.search) {
      const text = `%${filters.search.replace(/[\\%_]/g, '\\$&')}%`
      query.where((builder) => builder.whereILike('full_name', text).orWhereILike('email', text))
    }
    const users = await query.paginate(filters.page ?? 1, filters.perPage ?? 20)
    const qs = { ...filters }
    delete qs.page
    users.baseUrl('/api/v1/users')
    users.queryString({ ...qs, perPage: filters.perPage ?? 20 })
    return serialize(UserTransformer.paginate(users.all(), users.getMeta()))
  }
  async show({ params, response, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const { id } = await userIdValidator.validate(params)
    const user = await User.find(id)
    if (!user)
      return response.notFound({
        code: 'USER_NOT_FOUND',
        message: 'Usuário não encontrado.',
        fields: [],
      })
    return serialize(UserTransformer.transform(user))
  }
  async store({ request, response, auth, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const data = await request.validateUsing(createUserValidator)
    const user = await UserService.create(auth.getUserOrFail().id, data)
    return response.created(await serialize(UserTransformer.transform(user)))
  }
  async update({ params, request, response, auth, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const { id } = await userIdValidator.validate(params)
    const data = await request.validateUsing(updateUserValidator)
    return serialize(
      UserTransformer.transform(await UserService.update(auth.getUserOrFail().id, id, data))
    )
  }
  async destroy({ params, response, auth }: HttpContext) {
    const { id } = await userIdValidator.validate(params)
    await UserService.update(auth.getUserOrFail().id, id, { isActive: false })
    return response.noContent()
  }
}
