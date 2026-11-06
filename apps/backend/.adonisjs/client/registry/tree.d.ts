/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  drive: {
    authors: {
      serve: typeof routes['drive.authors.serve']
    }
    bookCovers: {
      serve: typeof routes['drive.bookCovers.serve']
    }
  }
  panel: {
    index: typeof routes['panel.index']
    styles: typeof routes['panel.styles']
    script: typeof routes['panel.script']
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
  categories: {
    index: typeof routes['categories.index']
    store: typeof routes['categories.store']
    show: typeof routes['categories.show']
    update: typeof routes['categories.update']
    destroy: typeof routes['categories.destroy']
  }
  bookMedia: {
    cover: typeof routes['book_media.cover']
    removeCover: typeof routes['book_media.remove_cover']
    ebook: typeof routes['book_media.ebook']
    removeEbook: typeof routes['book_media.remove_ebook']
  }
  books: {
    index: typeof routes['books.index']
    store: typeof routes['books.store']
    show: typeof routes['books.show']
    update: typeof routes['books.update']
    destroy: typeof routes['books.destroy']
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
