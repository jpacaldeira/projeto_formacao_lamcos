import app from '@adonisjs/core/services/app'
import { S3Client } from '@aws-sdk/client-s3'
import env from '#start/env'
import { defineConfig, services } from '@adonisjs/drive'
import type { DriverFactory, InferDriveDisks } from '@adonisjs/drive/types'

const localDisks = {
  // Este disco público guarda somente fotos de autores, nunca e-books.
  authors: services.fs({
    location: app.makePath('storage/authors'),
    serveFiles: true,
    routeBasePath: '/uploads/authors',
    visibility: 'public',
  }),
  bookCovers: services.fs({
    location: app.makePath('storage/book-covers'),
    serveFiles: true,
    routeBasePath: '/uploads/book-covers',
    visibility: 'public',
  }),
  avatars: services.fs({
    location: app.makePath('storage/avatars'),
    serveFiles: false,
    visibility: 'private',
  }),
  ebooks: services.fs({
    location: app.makePath('storage/ebooks'),
    serveFiles: false,
    visibility: 'private',
  }),
}

function s3Disks() {
  const region = env.get('AWS_REGION')
  const publicBucket = env.get('S3_PUBLIC_BUCKET')
  const privateBucket = env.get('S3_PRIVATE_BUCKET')
  if (!region || !publicBucket || !privateBucket) {
    throw new Error('DRIVE_DRIVER=s3 exige AWS_REGION, S3_PUBLIC_BUCKET e S3_PRIVATE_BUCKET.')
  }
  if (publicBucket === privateBucket) {
    throw new Error('S3_PUBLIC_BUCKET e S3_PRIVATE_BUCKET devem ser diferentes.')
  }

  const endpoint = env.get('S3_ENDPOINT')
  const publicUrl = env.get('S3_PUBLIC_URL')
  const client = new S3Client({
    region,
    ...(endpoint && {
      endpoint,
      forcePathStyle: true,
      requestChecksumCalculation: 'WHEN_REQUIRED',
    }),
  })
  // O acesso anônimo ao bucket público é definido pela política do provedor.
  const publicStorage = services.s3({
    client,
    bucket: publicBucket,
    visibility: 'public',
    supportsACL: false,
    cdnUrl: publicUrl ? `${publicUrl.replace(/\/+$/, '')}/` : undefined,
  })
  const privateStorage = services.s3({
    client,
    bucket: privateBucket,
    visibility: 'private',
    supportsACL: false,
  })
  return {
    authors: publicStorage,
    bookCovers: publicStorage,
    avatars: privateStorage,
    ebooks: privateStorage,
  }
}

type StorageDisks = Record<keyof typeof localDisks, DriverFactory>

const driveConfig = defineConfig<StorageDisks>({
  default: 'authors',
  services: env.get('DRIVE_DRIVER') === 's3' ? s3Disks() : localDisks,
})

export default driveConfig

declare module '@adonisjs/drive/types' {
  export interface DriveDisks extends InferDriveDisks<typeof driveConfig> {}
}
