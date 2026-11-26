import { BaseTransformer } from '@adonisjs/core/transformers'
import type License from '#models/license'
import type { commerceReferences } from '#services/commerce_references'

export function licenseResource(license: License, references?: Awaited<ReturnType<typeof commerceReferences>>) {
  return {
    id: license.id,
    userId: license.userId,
    bookId: license.bookId,
    origin: license.origin,
    orderId: license.orderId,
    status: license.status,
    grantedAt: license.grantedAt.toISO(),
    revokedAt: license.revokedAt?.toISO() ?? null,
    ...(references && {
      account: references.accounts.get(license.userId) ?? null,
      book: references.books.get(license.bookId) ?? null,
    }),
  }
}
export default class LicenseTransformer extends BaseTransformer<
  ReturnType<typeof licenseResource>
> {
  toObject() {
    return this.resource
  }
}
