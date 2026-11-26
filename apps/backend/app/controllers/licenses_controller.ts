import type { HttpContext } from '@adonisjs/core/http'
import License from '#models/license'
import CommerceService from '#services/commerce_service'
import { commerceReferences } from '#services/commerce_references'
import LicenseTransformer, { licenseResource } from '#transformers/license_transformer'
import { commerceIdValidator, courtesyValidator, listLicensesValidator } from '#validators/commerce'
import { commerceError } from '#exceptions/commerce_error'

export default class LicensesController {
  async index({ request, serialize }: HttpContext) {
    const filters = await request.validateUsing(listLicensesValidator)
    const query = License.query().orderBy('id', 'desc')
    if (filters.userId) query.where('user_id', filters.userId)
    if (filters.bookId) query.where('book_id', filters.bookId)
    if (filters.status) query.where('status', filters.status)
    const licenses = await query.paginate(filters.page ?? 1, filters.perPage ?? 20)
    licenses.baseUrl('/api/v1/licenses')
    licenses.queryString({
      perPage: filters.perPage ?? 20,
      ...(filters.userId ? { userId: filters.userId } : {}),
      ...(filters.bookId ? { bookId: filters.bookId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
    })
    const rows = licenses.all()
    const references = await commerceReferences(
      rows.map((row) => row.userId),
      rows.map((row) => row.bookId)
    )
    return serialize(
      LicenseTransformer.paginate(rows.map((row) => licenseResource(row, references)), licenses.getMeta())
    )
  }
  async courtesy({ request, response, auth, serialize }: HttpContext) {
    const { userId, bookId } = await request.validateUsing(courtesyValidator)
    try {
      const license = await CommerceService.courtesy(auth.getUserOrFail(), userId, bookId)
      return response.created(
        await serialize(LicenseTransformer.transform(licenseResource(license)))
      )
    } catch (error) {
      return commerceError(response, error)
    }
  }
  async revoke({ params, response, auth, serialize }: HttpContext) {
    const { id } = await commerceIdValidator.validate(params)
    try {
      const license = await CommerceService.revokeCourtesy(auth.getUserOrFail(), id)
      return serialize(LicenseTransformer.transform(licenseResource(license)))
    } catch (error) {
      return commerceError(response, error)
    }
  }
}
