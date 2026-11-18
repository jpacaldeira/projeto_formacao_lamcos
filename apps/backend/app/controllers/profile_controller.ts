import UserTransformer from '#transformers/user_transformer'
import UserService from '#services/user_service'
import { updateProfileValidator, changePasswordValidator } from '#validators/user_management'
import type { HttpContext } from '@adonisjs/core/http'

export default class ProfileController {
  async show({ auth, response, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const user = auth.getUserOrFail()
    await user.load((loader) => loader.load('favoriteAuthor'))
    return serialize(UserTransformer.transform(user))
  }
  async update({ auth, request, response, serialize }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const data = await request.validateUsing(updateProfileValidator)
    return serialize(
      UserTransformer.transform(await UserService.updateProfile(auth.getUserOrFail().id, data))
    )
  }
  async password({ auth, request, response }: HttpContext) {
    const data = await request.validateUsing(changePasswordValidator)
    await UserService.changePassword(auth.getUserOrFail().id, data.currentPassword, data.password)
    return response.noContent()
  }
}
