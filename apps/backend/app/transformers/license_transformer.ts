import { BaseTransformer } from '@adonisjs/core/transformers'
import type License from '#models/license'

export function licenseResource(license: License) {
  return {
    id: license.id,
    userId: license.userId,
    bookId: license.bookId,
    origin: license.origin,
    orderId: license.orderId,
    status: license.status,
    grantedAt: license.grantedAt.toISO(),
    revokedAt: license.revokedAt?.toISO() ?? null,
  }
}
export default class LicenseTransformer extends BaseTransformer<
  ReturnType<typeof licenseResource>
> {
  toObject() {
    return this.resource
  }
}
