/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

export type { Route, Path } from './schema.d.ts'

const placeholder: any = {}

const routes = {
  'drive.authors.serve': {
    methods: ["GET","HEAD"],
    pattern: '/uploads/authors/*',
    tokens: [[0,"uploads"],[0,"authors"],[2,"*"]],
    types: placeholder as Registry['drive.authors.serve']['types'],
  },
  'drive.bookCovers.serve': {
    methods: ["GET","HEAD"],
    pattern: '/uploads/book-covers/*',
    tokens: [[0,"uploads"],[0,"book-covers"],[2,"*"]],
    types: placeholder as Registry['drive.bookCovers.serve']['types'],
  },
  'panel.index': {
    methods: ["GET","HEAD"],
    pattern: '/painel',
    tokens: [[0,"painel"]],
    types: placeholder as Registry['panel.index']['types'],
  },
  'panel.styles': {
    methods: ["GET","HEAD"],
    pattern: '/painel/styles.css',
    tokens: [[0,"painel"],[0,"styles.css"]],
    types: placeholder as Registry['panel.styles']['types'],
  },
  'panel.script': {
    methods: ["GET","HEAD"],
    pattern: '/painel/app.js',
    tokens: [[0,"painel"],[0,"app.js"]],
    types: placeholder as Registry['panel.script']['types'],
  },
  'reader_panel.index': {
    methods: ["GET","HEAD"],
    pattern: '/leitor',
    tokens: [[0,"leitor"]],
    types: placeholder as Registry['reader_panel.index']['types'],
  },
  'reader_panel.styles': {
    methods: ["GET","HEAD"],
    pattern: '/leitor/styles.css',
    tokens: [[0,"leitor"],[0,"styles.css"]],
    types: placeholder as Registry['reader_panel.styles']['types'],
  },
  'reader_panel.script': {
    methods: ["GET","HEAD"],
    pattern: '/leitor/app.js',
    tokens: [[0,"leitor"],[0,"app.js"]],
    types: placeholder as Registry['reader_panel.script']['types'],
  },
  'reader_panel.epub': {
    methods: ["GET","HEAD"],
    pattern: '/leitor/epub-reader.js',
    tokens: [[0,"leitor"],[0,"epub-reader.js"]],
    types: placeholder as Registry['reader_panel.epub']['types'],
  },
  'reader_panel.zip': {
    methods: ["GET","HEAD"],
    pattern: '/leitor/fflate.js',
    tokens: [[0,"leitor"],[0,"fflate.js"]],
    types: placeholder as Registry['reader_panel.zip']['types'],
  },
  'reader_panel.engine_asset': {
    methods: ["GET","HEAD"],
    pattern: '/leitor/engine/:asset',
    tokens: [[0,"leitor"],[0,"engine"],[1,"asset"]],
    types: placeholder as Registry['reader_panel.engine_asset']['types'],
  },
  'reader_panel.pdf_asset': {
    methods: ["GET","HEAD"],
    pattern: '/leitor/pdf-assets/:group/:asset',
    tokens: [[0,"leitor"],[0,"pdf-assets"],[1,"group"],[1,"asset"]],
    types: placeholder as Registry['reader_panel.pdf_asset']['types'],
  },
  'reviews.public_index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/catalog/books/:id/reviews',
    tokens: [[0,"api"],[0,"v1"],[0,"catalog"],[0,"books"],[1,"id"],[0,"reviews"]],
    types: placeholder as Registry['reviews.public_index']['types'],
  },
  'catalog.authors': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/catalog/authors',
    tokens: [[0,"api"],[0,"v1"],[0,"catalog"],[0,"authors"]],
    types: placeholder as Registry['catalog.authors']['types'],
  },
  'catalog.categories': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/catalog/categories',
    tokens: [[0,"api"],[0,"v1"],[0,"catalog"],[0,"categories"]],
    types: placeholder as Registry['catalog.categories']['types'],
  },
  'readers.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/readers/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"readers"],[1,"id"]],
    types: placeholder as Registry['readers.show']['types'],
  },
  'public_avatars.public_show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/readers/:id/avatar',
    tokens: [[0,"api"],[0,"v1"],[0,"readers"],[1,"id"],[0,"avatar"]],
    types: placeholder as Registry['public_avatars.public_show']['types'],
  },
  'catalog.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/catalog/books',
    tokens: [[0,"api"],[0,"v1"],[0,"catalog"],[0,"books"]],
    types: placeholder as Registry['catalog.index']['types'],
  },
  'catalog.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/catalog/books/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"catalog"],[0,"books"],[1,"id"]],
    types: placeholder as Registry['catalog.show']['types'],
  },
  'reports.sales': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/reports/sales',
    tokens: [[0,"api"],[0,"v1"],[0,"reports"],[0,"sales"]],
    types: placeholder as Registry['reports.sales']['types'],
  },
  'reports.csv': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/reports/sales.csv',
    tokens: [[0,"api"],[0,"v1"],[0,"reports"],[0,"sales.csv"]],
    types: placeholder as Registry['reports.csv']['types'],
  },
  'reports.best_sellers': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/reports/best-sellers',
    tokens: [[0,"api"],[0,"v1"],[0,"reports"],[0,"best-sellers"]],
    types: placeholder as Registry['reports.best_sellers']['types'],
  },
  'reports.reading': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/reports/reading',
    tokens: [[0,"api"],[0,"v1"],[0,"reports"],[0,"reading"]],
    types: placeholder as Registry['reports.reading']['types'],
  },
  'reports.ratings': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/reports/ratings',
    tokens: [[0,"api"],[0,"v1"],[0,"reports"],[0,"ratings"]],
    types: placeholder as Registry['reports.ratings']['types'],
  },
  'reviews.own': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/library/:bookId/review',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"review"]],
    types: placeholder as Registry['reviews.own']['types'],
  },
  'reviews.store': {
    methods: ["POST"],
    pattern: '/api/v1/library/:bookId/review',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"review"]],
    types: placeholder as Registry['reviews.store']['types'],
  },
  'reviews.update': {
    methods: ["PATCH"],
    pattern: '/api/v1/library/:bookId/review',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"review"]],
    types: placeholder as Registry['reviews.update']['types'],
  },
  'reviews.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/library/:bookId/review',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"review"]],
    types: placeholder as Registry['reviews.destroy']['types'],
  },
  'reviews.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/reviews',
    tokens: [[0,"api"],[0,"v1"],[0,"reviews"]],
    types: placeholder as Registry['reviews.index']['types'],
  },
  'reviews.hide': {
    methods: ["POST"],
    pattern: '/api/v1/reviews/:id/hide',
    tokens: [[0,"api"],[0,"v1"],[0,"reviews"],[1,"id"],[0,"hide"]],
    types: placeholder as Registry['reviews.hide']['types'],
  },
  'reviews.restore': {
    methods: ["POST"],
    pattern: '/api/v1/reviews/:id/restore',
    tokens: [[0,"api"],[0,"v1"],[0,"reviews"],[1,"id"],[0,"restore"]],
    types: placeholder as Registry['reviews.restore']['types'],
  },
  'orders.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/orders',
    tokens: [[0,"api"],[0,"v1"],[0,"orders"]],
    types: placeholder as Registry['orders.index']['types'],
  },
  'orders.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/orders/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"orders"],[1,"id"]],
    types: placeholder as Registry['orders.show']['types'],
  },
  'orders.store': {
    methods: ["POST"],
    pattern: '/api/v1/orders',
    tokens: [[0,"api"],[0,"v1"],[0,"orders"]],
    types: placeholder as Registry['orders.store']['types'],
  },
  'orders.simulate': {
    methods: ["POST"],
    pattern: '/api/v1/orders/:id/simulate-payment',
    tokens: [[0,"api"],[0,"v1"],[0,"orders"],[1,"id"],[0,"simulate-payment"]],
    types: placeholder as Registry['orders.simulate']['types'],
  },
  'orders.cancel': {
    methods: ["POST"],
    pattern: '/api/v1/orders/:id/cancel',
    tokens: [[0,"api"],[0,"v1"],[0,"orders"],[1,"id"],[0,"cancel"]],
    types: placeholder as Registry['orders.cancel']['types'],
  },
  'orders.refund': {
    methods: ["POST"],
    pattern: '/api/v1/orders/:id/refund',
    tokens: [[0,"api"],[0,"v1"],[0,"orders"],[1,"id"],[0,"refund"]],
    types: placeholder as Registry['orders.refund']['types'],
  },
  'licenses.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/licenses',
    tokens: [[0,"api"],[0,"v1"],[0,"licenses"]],
    types: placeholder as Registry['licenses.index']['types'],
  },
  'licenses.courtesy': {
    methods: ["POST"],
    pattern: '/api/v1/licenses/courtesy',
    tokens: [[0,"api"],[0,"v1"],[0,"licenses"],[0,"courtesy"]],
    types: placeholder as Registry['licenses.courtesy']['types'],
  },
  'licenses.revoke': {
    methods: ["POST"],
    pattern: '/api/v1/licenses/:id/revoke',
    tokens: [[0,"api"],[0,"v1"],[0,"licenses"],[1,"id"],[0,"revoke"]],
    types: placeholder as Registry['licenses.revoke']['types'],
  },
  'library.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/library',
    tokens: [[0,"api"],[0,"v1"],[0,"library"]],
    types: placeholder as Registry['library.index']['types'],
  },
  'library.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/library/:bookId',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"]],
    types: placeholder as Registry['library.show']['types'],
  },
  'reading_progress.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/library/:bookId/progress',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"progress"]],
    types: placeholder as Registry['reading_progress.show']['types'],
  },
  'reading_progress.save': {
    methods: ["PUT"],
    pattern: '/api/v1/library/:bookId/progress',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"progress"]],
    types: placeholder as Registry['reading_progress.save']['types'],
  },
  'annotations.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/library/:bookId/annotations',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"annotations"]],
    types: placeholder as Registry['annotations.index']['types'],
  },
  'annotations.store': {
    methods: ["POST"],
    pattern: '/api/v1/library/:bookId/annotations',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"annotations"]],
    types: placeholder as Registry['annotations.store']['types'],
  },
  'annotations.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/library/:bookId/annotations/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"annotations"],[1,"id"]],
    types: placeholder as Registry['annotations.show']['types'],
  },
  'annotations.update': {
    methods: ["PUT"],
    pattern: '/api/v1/library/:bookId/annotations/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"annotations"],[1,"id"]],
    types: placeholder as Registry['annotations.update']['types'],
  },
  'annotations.partial_update': {
    methods: ["PATCH"],
    pattern: '/api/v1/library/:bookId/annotations/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"annotations"],[1,"id"]],
    types: placeholder as Registry['annotations.partial_update']['types'],
  },
  'annotations.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/library/:bookId/annotations/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"annotations"],[1,"id"]],
    types: placeholder as Registry['annotations.destroy']['types'],
  },
  'library.access': {
    methods: ["POST"],
    pattern: '/api/v1/library/:bookId/access',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"access"]],
    types: placeholder as Registry['library.access']['types'],
  },
  'library.file': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/library/:bookId/file',
    tokens: [[0,"api"],[0,"v1"],[0,"library"],[1,"bookId"],[0,"file"]],
    types: placeholder as Registry['library.file']['types'],
  },
  'authors.photo': {
    methods: ["POST"],
    pattern: '/api/v1/authors/:id/photo',
    tokens: [[0,"api"],[0,"v1"],[0,"authors"],[1,"id"],[0,"photo"]],
    types: placeholder as Registry['authors.photo']['types'],
  },
  'authors.remove_photo': {
    methods: ["DELETE"],
    pattern: '/api/v1/authors/:id/photo',
    tokens: [[0,"api"],[0,"v1"],[0,"authors"],[1,"id"],[0,"photo"]],
    types: placeholder as Registry['authors.remove_photo']['types'],
  },
  'authors.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/authors',
    tokens: [[0,"api"],[0,"v1"],[0,"authors"]],
    types: placeholder as Registry['authors.index']['types'],
  },
  'authors.store': {
    methods: ["POST"],
    pattern: '/api/v1/authors',
    tokens: [[0,"api"],[0,"v1"],[0,"authors"]],
    types: placeholder as Registry['authors.store']['types'],
  },
  'authors.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/authors/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"authors"],[1,"id"]],
    types: placeholder as Registry['authors.show']['types'],
  },
  'authors.update': {
    methods: ["PUT","PATCH"],
    pattern: '/api/v1/authors/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"authors"],[1,"id"]],
    types: placeholder as Registry['authors.update']['types'],
  },
  'authors.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/authors/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"authors"],[1,"id"]],
    types: placeholder as Registry['authors.destroy']['types'],
  },
  'categories.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/categories',
    tokens: [[0,"api"],[0,"v1"],[0,"categories"]],
    types: placeholder as Registry['categories.index']['types'],
  },
  'categories.store': {
    methods: ["POST"],
    pattern: '/api/v1/categories',
    tokens: [[0,"api"],[0,"v1"],[0,"categories"]],
    types: placeholder as Registry['categories.store']['types'],
  },
  'categories.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/categories/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"categories"],[1,"id"]],
    types: placeholder as Registry['categories.show']['types'],
  },
  'categories.update': {
    methods: ["PUT","PATCH"],
    pattern: '/api/v1/categories/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"categories"],[1,"id"]],
    types: placeholder as Registry['categories.update']['types'],
  },
  'categories.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/categories/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"categories"],[1,"id"]],
    types: placeholder as Registry['categories.destroy']['types'],
  },
  'book_media.limits': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/books/upload-limits',
    tokens: [[0,"api"],[0,"v1"],[0,"books"],[0,"upload-limits"]],
    types: placeholder as Registry['book_media.limits']['types'],
  },
  'book_media.metadata': {
    methods: ["POST"],
    pattern: '/api/v1/books/ebook-metadata',
    tokens: [[0,"api"],[0,"v1"],[0,"books"],[0,"ebook-metadata"]],
    types: placeholder as Registry['book_media.metadata']['types'],
  },
  'book_media.cover': {
    methods: ["POST"],
    pattern: '/api/v1/books/:id/cover',
    tokens: [[0,"api"],[0,"v1"],[0,"books"],[1,"id"],[0,"cover"]],
    types: placeholder as Registry['book_media.cover']['types'],
  },
  'book_media.remove_cover': {
    methods: ["DELETE"],
    pattern: '/api/v1/books/:id/cover',
    tokens: [[0,"api"],[0,"v1"],[0,"books"],[1,"id"],[0,"cover"]],
    types: placeholder as Registry['book_media.remove_cover']['types'],
  },
  'book_media.ebook': {
    methods: ["POST"],
    pattern: '/api/v1/books/:id/ebook',
    tokens: [[0,"api"],[0,"v1"],[0,"books"],[1,"id"],[0,"ebook"]],
    types: placeholder as Registry['book_media.ebook']['types'],
  },
  'book_media.remove_ebook': {
    methods: ["DELETE"],
    pattern: '/api/v1/books/:id/ebook',
    tokens: [[0,"api"],[0,"v1"],[0,"books"],[1,"id"],[0,"ebook"]],
    types: placeholder as Registry['book_media.remove_ebook']['types'],
  },
  'books.restore': {
    methods: ["POST"],
    pattern: '/api/v1/books/:id/restore',
    tokens: [[0,"api"],[0,"v1"],[0,"books"],[1,"id"],[0,"restore"]],
    types: placeholder as Registry['books.restore']['types'],
  },
  'books.block_access': {
    methods: ["POST"],
    pattern: '/api/v1/books/:id/block-access',
    tokens: [[0,"api"],[0,"v1"],[0,"books"],[1,"id"],[0,"block-access"]],
    types: placeholder as Registry['books.block_access']['types'],
  },
  'books.unblock_access': {
    methods: ["POST"],
    pattern: '/api/v1/books/:id/unblock-access',
    tokens: [[0,"api"],[0,"v1"],[0,"books"],[1,"id"],[0,"unblock-access"]],
    types: placeholder as Registry['books.unblock_access']['types'],
  },
  'books.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/books',
    tokens: [[0,"api"],[0,"v1"],[0,"books"]],
    types: placeholder as Registry['books.index']['types'],
  },
  'books.store': {
    methods: ["POST"],
    pattern: '/api/v1/books',
    tokens: [[0,"api"],[0,"v1"],[0,"books"]],
    types: placeholder as Registry['books.store']['types'],
  },
  'books.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/books/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"books"],[1,"id"]],
    types: placeholder as Registry['books.show']['types'],
  },
  'books.update': {
    methods: ["PUT","PATCH"],
    pattern: '/api/v1/books/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"books"],[1,"id"]],
    types: placeholder as Registry['books.update']['types'],
  },
  'books.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/books/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"books"],[1,"id"]],
    types: placeholder as Registry['books.destroy']['types'],
  },
  'users.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/users',
    tokens: [[0,"api"],[0,"v1"],[0,"users"]],
    types: placeholder as Registry['users.index']['types'],
  },
  'users.store': {
    methods: ["POST"],
    pattern: '/api/v1/users',
    tokens: [[0,"api"],[0,"v1"],[0,"users"]],
    types: placeholder as Registry['users.store']['types'],
  },
  'users.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/users/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"users"],[1,"id"]],
    types: placeholder as Registry['users.show']['types'],
  },
  'users.update': {
    methods: ["PUT","PATCH"],
    pattern: '/api/v1/users/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"users"],[1,"id"]],
    types: placeholder as Registry['users.update']['types'],
  },
  'users.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/users/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"users"],[1,"id"]],
    types: placeholder as Registry['users.destroy']['types'],
  },
  'user_avatars.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/users/:id/avatar',
    tokens: [[0,"api"],[0,"v1"],[0,"users"],[1,"id"],[0,"avatar"]],
    types: placeholder as Registry['user_avatars.show']['types'],
  },
  'user_avatars.store': {
    methods: ["POST"],
    pattern: '/api/v1/users/:id/avatar',
    tokens: [[0,"api"],[0,"v1"],[0,"users"],[1,"id"],[0,"avatar"]],
    types: placeholder as Registry['user_avatars.store']['types'],
  },
  'user_avatars.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/users/:id/avatar',
    tokens: [[0,"api"],[0,"v1"],[0,"users"],[1,"id"],[0,"avatar"]],
    types: placeholder as Registry['user_avatars.destroy']['types'],
  },
  'auth.new_account.store': {
    methods: ["POST"],
    pattern: '/api/v1/auth/signup',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"signup"]],
    types: placeholder as Registry['auth.new_account.store']['types'],
  },
  'auth.access_tokens.store': {
    methods: ["POST"],
    pattern: '/api/v1/auth/login',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"login"]],
    types: placeholder as Registry['auth.access_tokens.store']['types'],
  },
  'profile.profile.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/account/profile',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"profile"]],
    types: placeholder as Registry['profile.profile.show']['types'],
  },
  'profile.profile.update': {
    methods: ["PATCH"],
    pattern: '/api/v1/account/profile',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"profile"]],
    types: placeholder as Registry['profile.profile.update']['types'],
  },
  'profile.profile.password': {
    methods: ["POST"],
    pattern: '/api/v1/account/password',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"password"]],
    types: placeholder as Registry['profile.profile.password']['types'],
  },
  'profile.access_tokens.destroy': {
    methods: ["POST"],
    pattern: '/api/v1/account/logout',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"logout"]],
    types: placeholder as Registry['profile.access_tokens.destroy']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
