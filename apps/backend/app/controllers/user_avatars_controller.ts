import { randomUUID } from 'node:crypto'
import { open } from 'node:fs/promises'
import { extname } from 'node:path'
import type { HttpContext } from '@adonisjs/core/http'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import drive from '@adonisjs/drive/services/main'
import UserService from '#services/user_service'
import User from '#models/user'
import UserTransformer from '#transformers/user_transformer'
import { UserError } from '#exceptions/user_error'
import { streamApiFile } from '#exceptions/api_error'
import { userIdValidator, userAvatarValidator } from '#validators/user_management'

const avatarNotFound = {
  code: 'USER_AVATAR_NOT_FOUND',
  message: 'Avatar não encontrado.',
  fields: [],
}

async function extension(file: MultipartFile) {
  if (!file.tmpPath) return null
  const handle = await open(file.tmpPath, 'r')
  const header = Buffer.alloc(12)
  let bytes: Buffer
  try {
    const result = await handle.read(header, 0, header.length, 0)
    bytes = header.subarray(0, result.bytesRead)
  } finally {
    await handle.close()
  }
  const ext = extname(file.clientName).slice(1).toLowerCase()
  if (ext === 'png' && bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')))
    return 'png'
  if (['jpg', 'jpeg'].includes(ext) && bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex')))
    return 'jpg'
  if (
    ext === 'webp' &&
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP'
  )
    return 'webp'
  return null
}

export default class UserAvatarsController {
  async show({ params, request, response, auth }: HttpContext) {
    response
      .header('Cache-Control', 'private, no-store')
      .header('X-Content-Type-Options', 'nosniff')
    const { id } = await userIdValidator.validate(params)
    const user = await UserService.avatarOwner(auth.getUserOrFail().id, id)
    return this.sendAvatar(user, request, response)
  }
  async publicShow({ params, request, response }: HttpContext) {
    response
      .header('Cache-Control', 'private, no-store')
      .header('X-Content-Type-Options', 'nosniff')
    const { id } = await userIdValidator.validate(params)
    const user = await User.query().where({ id, isPublic: true, isActive: true }).first()
    if (!user) return this.missing(response)
    return this.sendAvatar(user, request, response)
  }
  private async sendAvatar(
    user: User,
    request: HttpContext['request'],
    response: HttpContext['response']
  ) {
    const disk = drive.use('avatars')
    if (!user.avatarPath || !(await disk.exists(user.avatarPath))) return this.missing(response)
    const type = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
    }[extname(user.avatarPath)]
    if (!type) return this.missing(response)
    const metadata = await disk.getMetaData(user.avatarPath)
    response.header('Content-Type', type).header('Content-Length', String(metadata.contentLength))
    return request.method() === 'HEAD'
      ? response.send(null)
      : streamApiFile(response, await disk.getStream(user.avatarPath), avatarNotFound)
  }
  async store({ params, request, response, auth, serialize, logger }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const { id } = await userIdValidator.validate(params)
    const actorId = auth.getUserOrFail().id
    await UserService.avatarOwner(actorId, id)
    const { avatar } = await request.validateUsing(userAvatarValidator)
    const ext = await extension(avatar)
    if (!ext)
      throw new UserError(
        'INVALID_USER_AVATAR',
        'O conteúdo da imagem não corresponde ao formato permitido.',
        422
      )
    const key = `${randomUUID()}.${ext}`
    let result
    try {
      await avatar.moveToDisk(key, 'avatars', { contentLength: avatar.size })
      result = await UserService.setAvatar(actorId, id, key)
    } catch (error) {
      await this.cleanup(key, logger)
      throw error
    }
    await this.cleanup(result.previousPath, logger)
    return serialize(UserTransformer.transform(result.user))
  }
  async destroy({ params, response, auth, logger }: HttpContext) {
    const { id } = await userIdValidator.validate(params)
    const result = await UserService.setAvatar(auth.getUserOrFail().id, id, null)
    await this.cleanup(result.previousPath, logger)
    return response.noContent()
  }
  private missing(response: HttpContext['response']) {
    return response.notFound(avatarNotFound)
  }
  private async cleanup(key: string | null, logger: HttpContext['logger']) {
    if (!key) return
    try {
      await drive.use('avatars').delete(key)
    } catch (error) {
      logger.warn({ err: error }, 'Não foi possível concluir a limpeza de um avatar.')
    }
  }
}
