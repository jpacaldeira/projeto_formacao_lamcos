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
