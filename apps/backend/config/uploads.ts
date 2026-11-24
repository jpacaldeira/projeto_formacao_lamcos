import env from '#start/env'

export const ebookMaxSizeMb = env.get('EBOOK_MAX_SIZE_MB') ?? 20

// Preserve room for multipart metadata and the existing ceiling for other uploads.
const multipartMaxSizeMb = Math.max(25, ebookMaxSizeMb + 5)
export const multipartMaxSize = multipartMaxSizeMb * 1024 * 1024

if (
  ebookMaxSizeMb < 1 ||
  !Number.isSafeInteger(ebookMaxSizeMb) ||
  !Number.isSafeInteger(multipartMaxSize)
) {
  throw new Error('EBOOK_MAX_SIZE_MB deve ser um número inteiro positivo em MB.')
}
