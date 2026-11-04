import User from '#models/user'
import { BaseSeeder } from '@adonisjs/lucid/seeders'

export default class DevelopmentUsersSeeder extends BaseSeeder {
  static environment = ['development']

  async run() {
    const profiles: { email: string; fullName: string; role: User['role'] }[] = [
      { email: 'admin@livraria.test', fullName: 'Administrador de teste', role: 'admin' },
      { email: 'editor@livraria.test', fullName: 'Editor de teste', role: 'editor' },
      { email: 'support@livraria.test', fullName: 'Atendimento de teste', role: 'support' },
      { email: 'reader@livraria.test', fullName: 'Leitor de teste', role: 'reader' },
    ]

    for (const profile of profiles) {
      // firstOrCreate preserva contas e senhas que já existam.
      await User.firstOrCreate(
        { email: profile.email },
        { ...profile, password: 'DevAutores123!', isActive: true }
      )
    }
  }
}
