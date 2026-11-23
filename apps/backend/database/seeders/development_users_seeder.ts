import User from '#models/user'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DateTime } from 'luxon'

export const demoReaders = {
  clara: { email: 'clara.demo@livraria.test', fullName: 'Clara Nogueira', isPublic: true },
  rafael: { email: 'rafael.demo@livraria.test', fullName: 'Rafael Menezes', isPublic: true },
  beatriz: { email: 'beatriz.demo@livraria.test', fullName: 'Beatriz Alves', isPublic: false },
}

export default class DevelopmentUsersSeeder extends BaseSeeder {
  static environment = ['development']

  async run() {
    const profiles: { email: string; fullName: string; role: User['role']; isPublic?: boolean }[] =
      [
        { email: 'admin@livraria.test', fullName: 'Administrador de teste', role: 'admin' },
        { email: 'editor@livraria.test', fullName: 'Editor de teste', role: 'editor' },
        { email: 'support@livraria.test', fullName: 'Atendimento de teste', role: 'support' },
        { email: 'reader@livraria.test', fullName: 'Leitor de teste', role: 'reader' },
        ...Object.values(demoReaders).map((reader) => ({ ...reader, role: 'reader' as const })),
      ]

    await this.client.transaction(async (trx) => {
      await trx.rawQuery('SELECT pg_advisory_xact_lock(hashtext(?))', ['orelha-development-users'])
      for (const profile of profiles) {
        // firstOrCreate preserva contas e senhas que já existam.
        await User.firstOrCreate(
          { email: profile.email },
          {
            ...profile,
            password: 'DevAutores123!',
            isActive: true,
            ...(profile.isPublic !== undefined && {
              createdAt: DateTime.utc().minus({ days: 30 }),
            }),
          },
          { client: trx }
        )
      }
    })
  }
}
