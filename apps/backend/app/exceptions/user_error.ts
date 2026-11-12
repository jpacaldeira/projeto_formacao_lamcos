export class UserError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: 403 | 404 | 409 | 422 = 409,
    readonly fields: { field: string; rule: string }[] = []
  ) {
    super(message)
    this.name = 'UserError'
  }
}
