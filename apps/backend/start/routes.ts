/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import { loginThrottle } from '#start/limiter'
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.get('/', () => {
  return { hello: 'world' }
})

const Panel = () => import('#controllers/panel_controller')
router.get('/painel', [Panel, 'index'])
router.get('/painel/styles.css', [Panel, 'styles'])
router.get('/painel/app.js', [Panel, 'script'])

router
  .group(() => {
    router
      .group(() => {
        router.post('authors/:id/photo', [controllers.Authors, 'photo'])
        router.delete('authors/:id/photo', [controllers.Authors, 'removePhoto'])
        router.resource('authors', controllers.Authors).apiOnly()
        router.resource('categories', () => import('#controllers/categories_controller')).apiOnly()
        const BookMedia = () => import('#controllers/book_media_controller')
        router.post('books/:id/cover', [BookMedia, 'cover'])
        router.delete('books/:id/cover', [BookMedia, 'removeCover'])
        router.post('books/:id/ebook', [BookMedia, 'ebook'])
        router.delete('books/:id/ebook', [BookMedia, 'removeEbook'])
        router.resource('books', () => import('#controllers/books_controller')).apiOnly()
      })
      .use(middleware.auth())
      .use(middleware.catalog())

    router
      .group(() => {
        router.post('signup', [controllers.NewAccount, 'store'])
        router.post('login', [controllers.AccessTokens, 'store']).use(loginThrottle)
      })
      .prefix('auth')
      .as('auth')

    router
      .group(() => {
        router.get('profile', [controllers.Profile, 'show'])
        router.post('logout', [controllers.AccessTokens, 'destroy'])
      })
      .prefix('account')
      .as('profile')
      .use(middleware.auth())
  })
  .prefix('/api/v1')
