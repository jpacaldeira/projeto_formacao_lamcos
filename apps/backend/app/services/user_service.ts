import User from '#models/user'
import { UserError } from '#exceptions/user_error'
import { recordAudit } from '#services/audit_service'
import db from '@adonisjs/lucid/services/db'
import { errors as authErrors } from '@adonisjs/auth'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type { Infer } from '@vinejs/vine/types'
import type {
  createUserValidator,
  updateUserValidator,
  updateProfileValidator,
} from '#validators/user_management'

type Trx = TransactionClientContract
function snapshot(user: User) {
  // Lista explícita: nunca registrar senha, hash, token ou chave privada de arquivo.
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    hasAvatar: Boolean(user.avatarPath),
    favoriteBookId: user.favoriteBookId,
    favoriteAuthorId: user.favoriteAuthorId,
    isPublic: user.isPublic,
    showReadCount: user.showReadCount,
    createdAt: user.createdAt.toISO(),
    updatedAt: user.updatedAt?.toISO() ?? null,
  }
}
function missing(): never {
  throw new UserError('USER_NOT_FOUND', 'Usuário não encontrado.', 404)
}
async function lockUsers(trx: Trx, actorId: number, targetId = actorId) {
  const ids = [...new Set([actorId, targetId])].sort((a, b) => a - b)
  // Ordem global de IDs e NO KEY UPDATE: compatível com KEY SHARE das FKs de auditoria.
  await trx.rawQuery(
    `SELECT id FROM users WHERE id IN (${ids.map(() => '?').join(',')}) ORDER BY id FOR NO KEY UPDATE`,
    ids
  )
  const users = await User.query({ client: trx }).whereIn('id', ids)
  const actor = users.find((user) => user.id === actorId)
  if (!actor?.isActive) throw new UserError('ACCOUNT_INACTIVE', 'Esta conta está inativa.', 403)
  return { actor, target: users.find((user) => user.id === targetId) }
}
function requireAdmin(user: User) {
  if (user.role !== 'admin')
    throw new UserError(
      'USER_ADMIN_REQUIRED',
      'Somente administradores podem gerenciar usuários.',
      403
    )
}
function requireAvatarAccess(actor: User, targetId: number) {
  if (actor.id !== targetId && actor.role !== 'admin') return missing()
}
async function revokeTokens(trx: Trx, userId: number) {
  await trx.from('auth_access_tokens').where('tokenable_id', userId).delete()
}
async function audit(
  trx: Trx,
  actorId: number,
  user: User,
  oldValues: Record<string, unknown> | null,
  extra = {}
) {
  await recordAudit(trx, {
    userId: actorId,
    action: oldValues ? 'update' : 'create',
    entityType: 'users',
    entityId: user.id,
    oldValues,
    newValues: { ...snapshot(user), ...extra },
  })
}
async function requirePassword(user: User, currentPassword?: string) {
  if (!currentPassword)
    throw new UserError('CURRENT_PASSWORD_REQUIRED', 'Informe sua senha atual.', 422, [
      { field: 'currentPassword', rule: 'required' },
    ])
  if (!(await user.verifyPassword(currentPassword)))
    throw new UserError('INVALID_CURRENT_PASSWORD', 'A senha atual não confere.', 422, [
      { field: 'currentPassword', rule: 'invalid' },
    ])
}

export default class UserService {
  static async issueAccessToken(verified: User, password: string) {
    return db.transaction(async (trx) => {
      const { actor } = await lockUsers(trx, verified.id)
      if (
        actor.email !== verified.email ||
        (actor.password !== verified.password && !(await actor.verifyPassword(password)))
      ) {
        throw new authErrors.E_INVALID_CREDENTIALS('Invalid user credentials')
      }
      // Token e lock usam a mesma conexão: commit atômico e sem esgotar o pool.
      // A política/expiração continua definida em User.accessTokens.
      const token = await User.accessTokens.usingTransaction(trx).create(actor)
      return { user: actor, token }
    })
  }

  static async create(actorId: number, data: Infer<typeof createUserValidator>) {
    return db.transaction(async (trx) => {
      const { actor } = await lockUsers(trx, actorId)
      requireAdmin(actor)
      const user = await User.create(
        {
          fullName: data.fullName,
          email: data.email,
          password: data.password,
          role: data.role ?? 'reader',
          isActive: data.isActive ?? true,
          avatarPath: null,
        },
        { client: trx }
      )
      await audit(trx, actor.id, user, null)
      return user
    })
  }

  static async update(actorId: number, id: number, data: Infer<typeof updateUserValidator>) {
    if (Object.keys(data).length === 0)
      throw new UserError('EMPTY_USER_UPDATE', 'Envie ao menos um campo para alterar.', 422)
    return db.transaction(async (trx) => {
      const { actor, target } = await lockUsers(trx, actorId, id)
      requireAdmin(actor)
      if (!target) return missing()
      if (
        actor.id === id &&
        ((data.role !== undefined && data.role !== actor.role) || data.isActive === false)
      ) {
        throw new UserError(
          'USER_SELF_ACCESS_CHANGE',
          'Um administrador não pode remover o próprio acesso. Use outro administrador.'
        )
      }
      const old = snapshot(target)
      target.merge(data)
      await target.save()
      if (
        old.role !== target.role ||
        old.email !== target.email ||
        old.isActive !== target.isActive ||
        !target.isActive
      )
        await revokeTokens(trx, id)
      await audit(trx, actor.id, target, old)
      return target
    })
  }

  static async updateProfile(id: number, data: Infer<typeof updateProfileValidator>) {
    const fields = [
      'fullName',
      'email',
      'favoriteBookId',
      'favoriteAuthorId',
      'isPublic',
      'showReadCount',
    ] as const
    if (!fields.some((field) => data[field] !== undefined))
      throw new UserError(
        'EMPTY_PROFILE_UPDATE',
        'Envie ao menos um campo de perfil para alterar.',
        422
      )
    return db.transaction(async (trx) => {
      const { actor } = await lockUsers(trx, id)
      const old = snapshot(actor)
      if (data.favoriteBookId !== undefined && data.favoriteBookId !== null) {
        const book = await trx
          .from('books')
          .where('id', data.favoriteBookId)
          .where('status', 'published')
          .whereNull('deleted_at')
          .first()
        if (!book)
          throw new UserError('FAVORITE_BOOK_NOT_FOUND', 'Livro favorito indisponível.', 422)
      }
      if (data.favoriteAuthorId !== undefined && data.favoriteAuthorId !== null) {
        const author = await trx.from('authors').where('id', data.favoriteAuthorId).first()
        if (!author)
          throw new UserError('FAVORITE_AUTHOR_NOT_FOUND', 'Autor favorito não encontrado.', 422)
      }
      if (data.email !== undefined && data.email !== actor.email)
        await requirePassword(actor, data.currentPassword)
      actor.merge({
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.favoriteBookId !== undefined ? { favoriteBookId: data.favoriteBookId } : {}),
        ...(data.favoriteAuthorId !== undefined ? { favoriteAuthorId: data.favoriteAuthorId } : {}),
        ...(data.isPublic !== undefined ? { isPublic: data.isPublic } : {}),
        ...(data.showReadCount !== undefined ? { showReadCount: data.showReadCount } : {}),
      })
      await actor.save()
      if (old.email !== actor.email) await revokeTokens(trx, id)
      await audit(trx, id, actor, old)
      await actor.load('favoriteAuthor')
      return actor
    })
  }

  static async changePassword(id: number, currentPassword: string, password: string) {
    return db.transaction(async (trx) => {
      const { actor } = await lockUsers(trx, id)
      await requirePassword(actor, currentPassword)
      const old = snapshot(actor)
      actor.password = password
      await actor.save()
      await revokeTokens(trx, id)
      await audit(trx, id, actor, old, { passwordChanged: true })
    })
  }

  static async avatarOwner(actorId: number, id: number) {
    const actor = await User.find(actorId)
    if (!actor?.isActive) throw new UserError('ACCOUNT_INACTIVE', 'Esta conta está inativa.', 403)
    requireAvatarAccess(actor, id)
    const target = actorId === id ? actor : await User.find(id)
    return target ?? missing()
  }

  static async setAvatar(actorId: number, id: number, key: string | null) {
    return db.transaction(async (trx) => {
      const { actor, target } = await lockUsers(trx, actorId, id)
      requireAvatarAccess(actor, id)
      if (!target) return missing()
      const previousPath = target.avatarPath
      if (previousPath === key) return { user: target, previousPath: null }
      const old = snapshot(target)
      target.avatarPath = key
      await target.save()
      await audit(trx, actor.id, target, old, { avatarChanged: true })
      return { user: target, previousPath }
    })
  }
}
