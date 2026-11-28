import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'drive.authors.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'drive.bookCovers.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'panel.index': { paramsTuple?: []; params?: {} }
    'panel.styles': { paramsTuple?: []; params?: {} }
    'panel.script': { paramsTuple?: []; params?: {} }
    'reader_panel.index': { paramsTuple?: []; params?: {} }
    'reader_panel.mobile': { paramsTuple?: []; params?: {} }
    'reader_panel.mobile_script': { paramsTuple?: []; params?: {} }
    'reader_panel.mobile_styles': { paramsTuple?: []; params?: {} }
    'reader_panel.styles': { paramsTuple?: []; params?: {} }
    'reader_panel.script': { paramsTuple?: []; params?: {} }
    'reader_panel.epub': { paramsTuple?: []; params?: {} }
    'reader_panel.zip': { paramsTuple?: []; params?: {} }
    'reader_panel.engine_asset': { paramsTuple: [ParamValue]; params: {'asset': ParamValue} }
    'reader_panel.pdf_asset': { paramsTuple: [ParamValue,ParamValue]; params: {'group': ParamValue,'asset': ParamValue} }
    'reviews.public_index': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'catalog.authors': { paramsTuple?: []; params?: {} }
    'catalog.categories': { paramsTuple?: []; params?: {} }
    'readers.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'public_avatars.public_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'catalog.index': { paramsTuple?: []; params?: {} }
    'catalog.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'reports.sales': { paramsTuple?: []; params?: {} }
    'reports.csv': { paramsTuple?: []; params?: {} }
    'reports.best_sellers': { paramsTuple?: []; params?: {} }
    'reports.reading': { paramsTuple?: []; params?: {} }
    'reports.ratings': { paramsTuple?: []; params?: {} }
    'reviews.own': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'reviews.store': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'reviews.update': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'reviews.destroy': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'reviews.index': { paramsTuple?: []; params?: {} }
    'reviews.hide': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'reviews.restore': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.index': { paramsTuple?: []; params?: {} }
    'orders.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.store': { paramsTuple?: []; params?: {} }
    'orders.simulate': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.refund': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'licenses.index': { paramsTuple?: []; params?: {} }
    'licenses.courtesy': { paramsTuple?: []; params?: {} }
    'licenses.revoke': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'library.index': { paramsTuple?: []; params?: {} }
    'library.show': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'reading_progress.show': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'reading_progress.save': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'annotations.index': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'annotations.store': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'annotations.show': { paramsTuple: [ParamValue,ParamValue]; params: {'bookId': ParamValue,'id': ParamValue} }
    'annotations.update': { paramsTuple: [ParamValue,ParamValue]; params: {'bookId': ParamValue,'id': ParamValue} }
    'annotations.partial_update': { paramsTuple: [ParamValue,ParamValue]; params: {'bookId': ParamValue,'id': ParamValue} }
    'annotations.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'bookId': ParamValue,'id': ParamValue} }
    'library.access': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'library.file': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'authors.photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'authors.remove_photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'authors.index': { paramsTuple?: []; params?: {} }
    'authors.store': { paramsTuple?: []; params?: {} }
    'authors.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'authors.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'authors.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.index': { paramsTuple?: []; params?: {} }
    'categories.store': { paramsTuple?: []; params?: {} }
    'categories.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'book_media.limits': { paramsTuple?: []; params?: {} }
    'book_media.metadata': { paramsTuple?: []; params?: {} }
    'book_media.cover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'book_media.remove_cover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'book_media.ebook': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'book_media.remove_ebook': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'books.restore': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'books.block_access': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'books.unblock_access': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'books.index': { paramsTuple?: []; params?: {} }
    'books.store': { paramsTuple?: []; params?: {} }
    'books.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'books.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'books.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.index': { paramsTuple?: []; params?: {} }
    'users.store': { paramsTuple?: []; params?: {} }
    'users.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'user_avatars.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'user_avatars.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'user_avatars.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'auth.new_account.store': { paramsTuple?: []; params?: {} }
    'auth.access_tokens.store': { paramsTuple?: []; params?: {} }
    'profile.profile.show': { paramsTuple?: []; params?: {} }
    'profile.profile.update': { paramsTuple?: []; params?: {} }
    'profile.profile.password': { paramsTuple?: []; params?: {} }
    'profile.access_tokens.destroy': { paramsTuple?: []; params?: {} }
  }
  GET: {
    'drive.authors.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'drive.bookCovers.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'panel.index': { paramsTuple?: []; params?: {} }
    'panel.styles': { paramsTuple?: []; params?: {} }
    'panel.script': { paramsTuple?: []; params?: {} }
    'reader_panel.index': { paramsTuple?: []; params?: {} }
    'reader_panel.mobile': { paramsTuple?: []; params?: {} }
    'reader_panel.mobile_script': { paramsTuple?: []; params?: {} }
    'reader_panel.mobile_styles': { paramsTuple?: []; params?: {} }
    'reader_panel.styles': { paramsTuple?: []; params?: {} }
    'reader_panel.script': { paramsTuple?: []; params?: {} }
    'reader_panel.epub': { paramsTuple?: []; params?: {} }
    'reader_panel.zip': { paramsTuple?: []; params?: {} }
    'reader_panel.engine_asset': { paramsTuple: [ParamValue]; params: {'asset': ParamValue} }
    'reader_panel.pdf_asset': { paramsTuple: [ParamValue,ParamValue]; params: {'group': ParamValue,'asset': ParamValue} }
    'reviews.public_index': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'catalog.authors': { paramsTuple?: []; params?: {} }
    'catalog.categories': { paramsTuple?: []; params?: {} }
    'readers.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'public_avatars.public_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'catalog.index': { paramsTuple?: []; params?: {} }
    'catalog.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'reports.sales': { paramsTuple?: []; params?: {} }
    'reports.csv': { paramsTuple?: []; params?: {} }
    'reports.best_sellers': { paramsTuple?: []; params?: {} }
    'reports.reading': { paramsTuple?: []; params?: {} }
    'reports.ratings': { paramsTuple?: []; params?: {} }
    'reviews.own': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'reviews.index': { paramsTuple?: []; params?: {} }
    'orders.index': { paramsTuple?: []; params?: {} }
    'orders.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'licenses.index': { paramsTuple?: []; params?: {} }
    'library.index': { paramsTuple?: []; params?: {} }
    'library.show': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'reading_progress.show': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'annotations.index': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'annotations.show': { paramsTuple: [ParamValue,ParamValue]; params: {'bookId': ParamValue,'id': ParamValue} }
    'library.file': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'authors.index': { paramsTuple?: []; params?: {} }
    'authors.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.index': { paramsTuple?: []; params?: {} }
    'categories.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'book_media.limits': { paramsTuple?: []; params?: {} }
    'books.index': { paramsTuple?: []; params?: {} }
    'books.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.index': { paramsTuple?: []; params?: {} }
    'users.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'user_avatars.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'profile.profile.show': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'drive.authors.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'drive.bookCovers.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'panel.index': { paramsTuple?: []; params?: {} }
    'panel.styles': { paramsTuple?: []; params?: {} }
    'panel.script': { paramsTuple?: []; params?: {} }
    'reader_panel.index': { paramsTuple?: []; params?: {} }
    'reader_panel.mobile': { paramsTuple?: []; params?: {} }
    'reader_panel.mobile_script': { paramsTuple?: []; params?: {} }
    'reader_panel.mobile_styles': { paramsTuple?: []; params?: {} }
    'reader_panel.styles': { paramsTuple?: []; params?: {} }
    'reader_panel.script': { paramsTuple?: []; params?: {} }
    'reader_panel.epub': { paramsTuple?: []; params?: {} }
    'reader_panel.zip': { paramsTuple?: []; params?: {} }
    'reader_panel.engine_asset': { paramsTuple: [ParamValue]; params: {'asset': ParamValue} }
    'reader_panel.pdf_asset': { paramsTuple: [ParamValue,ParamValue]; params: {'group': ParamValue,'asset': ParamValue} }
    'reviews.public_index': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'catalog.authors': { paramsTuple?: []; params?: {} }
    'catalog.categories': { paramsTuple?: []; params?: {} }
    'readers.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'public_avatars.public_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'catalog.index': { paramsTuple?: []; params?: {} }
    'catalog.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'reports.sales': { paramsTuple?: []; params?: {} }
    'reports.csv': { paramsTuple?: []; params?: {} }
    'reports.best_sellers': { paramsTuple?: []; params?: {} }
    'reports.reading': { paramsTuple?: []; params?: {} }
    'reports.ratings': { paramsTuple?: []; params?: {} }
    'reviews.own': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'reviews.index': { paramsTuple?: []; params?: {} }
    'orders.index': { paramsTuple?: []; params?: {} }
    'orders.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'licenses.index': { paramsTuple?: []; params?: {} }
    'library.index': { paramsTuple?: []; params?: {} }
    'library.show': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'reading_progress.show': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'annotations.index': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'annotations.show': { paramsTuple: [ParamValue,ParamValue]; params: {'bookId': ParamValue,'id': ParamValue} }
    'library.file': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'authors.index': { paramsTuple?: []; params?: {} }
    'authors.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.index': { paramsTuple?: []; params?: {} }
    'categories.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'book_media.limits': { paramsTuple?: []; params?: {} }
    'books.index': { paramsTuple?: []; params?: {} }
    'books.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.index': { paramsTuple?: []; params?: {} }
    'users.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'user_avatars.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'profile.profile.show': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'reviews.store': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'reviews.hide': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'reviews.restore': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.store': { paramsTuple?: []; params?: {} }
    'orders.simulate': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.refund': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'licenses.courtesy': { paramsTuple?: []; params?: {} }
    'licenses.revoke': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'annotations.store': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'library.access': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'authors.photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'authors.store': { paramsTuple?: []; params?: {} }
    'categories.store': { paramsTuple?: []; params?: {} }
    'book_media.metadata': { paramsTuple?: []; params?: {} }
    'book_media.cover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'book_media.ebook': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'books.restore': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'books.block_access': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'books.unblock_access': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'books.store': { paramsTuple?: []; params?: {} }
    'users.store': { paramsTuple?: []; params?: {} }
    'user_avatars.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'auth.new_account.store': { paramsTuple?: []; params?: {} }
    'auth.access_tokens.store': { paramsTuple?: []; params?: {} }
    'profile.profile.password': { paramsTuple?: []; params?: {} }
    'profile.access_tokens.destroy': { paramsTuple?: []; params?: {} }
  }
  PATCH: {
    'reviews.update': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'annotations.partial_update': { paramsTuple: [ParamValue,ParamValue]; params: {'bookId': ParamValue,'id': ParamValue} }
    'authors.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'books.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'profile.profile.update': { paramsTuple?: []; params?: {} }
  }
  DELETE: {
    'reviews.destroy': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'annotations.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'bookId': ParamValue,'id': ParamValue} }
    'authors.remove_photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'authors.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'book_media.remove_cover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'book_media.remove_ebook': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'books.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'user_avatars.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  PUT: {
    'reading_progress.save': { paramsTuple: [ParamValue]; params: {'bookId': ParamValue} }
    'annotations.update': { paramsTuple: [ParamValue,ParamValue]; params: {'bookId': ParamValue,'id': ParamValue} }
    'authors.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'books.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}