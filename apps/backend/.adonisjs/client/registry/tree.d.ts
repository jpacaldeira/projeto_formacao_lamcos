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
  readerPanel: {
    index: typeof routes['reader_panel.index']
    styles: typeof routes['reader_panel.styles']
    script: typeof routes['reader_panel.script']
    epub: typeof routes['reader_panel.epub']
    zip: typeof routes['reader_panel.zip']
    engineAsset: typeof routes['reader_panel.engine_asset']
    pdfAsset: typeof routes['reader_panel.pdf_asset']
  }
  reviews: {
    publicIndex: typeof routes['reviews.public_index']
    own: typeof routes['reviews.own']
    store: typeof routes['reviews.store']
    update: typeof routes['reviews.update']
    destroy: typeof routes['reviews.destroy']
    index: typeof routes['reviews.index']
    hide: typeof routes['reviews.hide']
    restore: typeof routes['reviews.restore']
  }
  catalog: {
    authors: typeof routes['catalog.authors']
    categories: typeof routes['catalog.categories']
    index: typeof routes['catalog.index']
    show: typeof routes['catalog.show']
  }
  readers: {
    show: typeof routes['readers.show']
  }
  publicAvatars: {
    publicShow: typeof routes['public_avatars.public_show']
  }
  reports: {
    sales: typeof routes['reports.sales']
    csv: typeof routes['reports.csv']
    bestSellers: typeof routes['reports.best_sellers']
    reading: typeof routes['reports.reading']
    ratings: typeof routes['reports.ratings']
  }
  orders: {
    index: typeof routes['orders.index']
    show: typeof routes['orders.show']
    store: typeof routes['orders.store']
    simulate: typeof routes['orders.simulate']
    cancel: typeof routes['orders.cancel']
    refund: typeof routes['orders.refund']
  }
  licenses: {
    index: typeof routes['licenses.index']
    courtesy: typeof routes['licenses.courtesy']
    revoke: typeof routes['licenses.revoke']
  }
  library: {
    index: typeof routes['library.index']
    show: typeof routes['library.show']
    access: typeof routes['library.access']
    file: typeof routes['library.file']
  }
  readingProgress: {
    show: typeof routes['reading_progress.show']
    save: typeof routes['reading_progress.save']
  }
  annotations: {
    index: typeof routes['annotations.index']
    store: typeof routes['annotations.store']
    show: typeof routes['annotations.show']
    update: typeof routes['annotations.update']
    partialUpdate: typeof routes['annotations.partial_update']
    destroy: typeof routes['annotations.destroy']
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
    limits: typeof routes['book_media.limits']
    metadata: typeof routes['book_media.metadata']
    cover: typeof routes['book_media.cover']
    removeCover: typeof routes['book_media.remove_cover']
    ebook: typeof routes['book_media.ebook']
    removeEbook: typeof routes['book_media.remove_ebook']
  }
  books: {
    restore: typeof routes['books.restore']
    blockAccess: typeof routes['books.block_access']
    unblockAccess: typeof routes['books.unblock_access']
    index: typeof routes['books.index']
    store: typeof routes['books.store']
    show: typeof routes['books.show']
    update: typeof routes['books.update']
    destroy: typeof routes['books.destroy']
  }
  users: {
    index: typeof routes['users.index']
    store: typeof routes['users.store']
    show: typeof routes['users.show']
    update: typeof routes['users.update']
    destroy: typeof routes['users.destroy']
  }
  userAvatars: {
    show: typeof routes['user_avatars.show']
    store: typeof routes['user_avatars.store']
    destroy: typeof routes['user_avatars.destroy']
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
      update: typeof routes['profile.profile.update']
      password: typeof routes['profile.profile.password']
    }
    accessTokens: {
      destroy: typeof routes['profile.access_tokens.destroy']
    }
  }
}
