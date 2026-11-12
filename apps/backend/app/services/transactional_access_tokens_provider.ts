import { DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'
import type { DbAccessTokensProviderOptions } from '@adonisjs/auth/types/access_tokens'
import type { LucidModel } from '@adonisjs/lucid/types/model'
import type { QueryClientContract, TransactionClientContract } from '@adonisjs/lucid/types/database'

/** Um provider por transação, sem alterar o provider compartilhado entre requisições. */
export default class TransactionalAccessTokensProvider<
  T extends LucidModel,
> extends DbAccessTokensProvider<T> {
  constructor(
    options: DbAccessTokensProviderOptions<T>,
    private readonly transactionClient?: TransactionClientContract
  ) {
    super(options)
  }

  usingTransaction(trx: TransactionClientContract) {
    return new TransactionalAccessTokensProvider<T>(this.options, trx)
  }

  protected async getDb(): Promise<QueryClientContract> {
    return this.transactionClient ?? super.getDb()
  }
}
