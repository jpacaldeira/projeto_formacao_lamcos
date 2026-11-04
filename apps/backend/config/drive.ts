import app from '@adonisjs/core/services/app'
import { defineConfig, services } from '@adonisjs/drive'
import type { InferDriveDisks } from '@adonisjs/drive/types'

const driveConfig = defineConfig({
  default: 'authors',
  services: {
    // Este disco público guarda somente fotos de autores, nunca e-books.
    authors: services.fs({
      location: app.makePath('storage/authors'),
      serveFiles: true,
      routeBasePath: '/uploads/authors',
      visibility: 'public',
    }),
  },
})

export default driveConfig

declare module '@adonisjs/drive/types' {
  export interface DriveDisks extends InferDriveDisks<typeof driveConfig> {}
}
