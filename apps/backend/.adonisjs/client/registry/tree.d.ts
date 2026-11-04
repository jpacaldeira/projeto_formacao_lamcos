/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  drive: {
    authors: {
      serve: typeof routes['drive.authors.serve']
    }
  }
  authors: {
    photo: typeof routes['authors.photo']
    removePhoto: typeof routes['authors.remove_photo']
    index: typeof routes['authors.index']
    store: typeof routes['authors.store']
    show: typeof routes['authors.show']
    update: typeof routes['authors.update']
    destroy: typeof routes['authors.destroy']
  }
  auth: {
    newAccount: {
      store: typeof routes['auth.new_account.store']
    }
    accessTokens: {
      store: typeof routes['auth.access_tokens.store']
    }
  }
  profile: {
    profile: {
      show: typeof routes['profile.profile.show']
    }
    accessTokens: {
      destroy: typeof routes['profile.access_tokens.destroy']
    }
  }
}
