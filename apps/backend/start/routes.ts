/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import { loginIpThrottle, loginThrottle } from '#start/limiter'
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.get('/', () => {
  return { hello: 'world' }
})

const Panel = () => import('#controllers/panel_controller')
router.get('/painel', [Panel, 'index'])
router.get('/painel/styles.css', [Panel, 'styles'])
router.get('/painel/app.js', [Panel, 'script'])

const ReaderPanel = () => import('#controllers/reader_panel_controller')
router.get('/leitor', [ReaderPanel, 'index'])
router.get('/leitor/mobile', [ReaderPanel, 'mobile'])
router.get('/leitor/mobile.js', [ReaderPanel, 'mobileScript'])
router.get('/leitor/mobile.css', [ReaderPanel, 'mobileStyles'])
router.get('/leitor/mobile-annotations.js', [ReaderPanel, 'mobileAnnotations'])
router.get('/leitor/styles.css', [ReaderPanel, 'styles'])
router.get('/leitor/app.js', [ReaderPanel, 'script'])
router.get('/leitor/epub-reader.js', [ReaderPanel, 'epub'])
router.get('/leitor/fflate.js', [ReaderPanel, 'zip'])
router.get('/leitor/engine/:asset', [ReaderPanel, 'engineAsset'])
router.get('/leitor/pdf-assets/:group/:asset', [ReaderPanel, 'pdfAsset'])

router
  .group(() => {
    const Catalog = () => import('#controllers/catalog_controller')
    const Reviews = () => import('#controllers/reviews_controller')
    router.get('catalog/books/:id/reviews', [Reviews, 'publicIndex'])
    router.get('catalog/authors', [Catalog, 'authors'])
    router.get('catalog/categories', [Catalog, 'categories'])
    const Readers = () => import('#controllers/readers_controller')
    router.get('readers/:id', [Readers, 'show'])
    const PublicAvatars = () => import('#controllers/user_avatars_controller')
    router.get('readers/:id/avatar', [PublicAvatars, 'publicShow'])
    router.get('catalog/books', [Catalog, 'index'])
    router.get('catalog/books/:id', [Catalog, 'show'])

    const Orders = () => import('#controllers/orders_controller')
    const Reports = () => import('#controllers/reports_controller')
    const Licenses = () => import('#controllers/licenses_controller')
    const Library = () => import('#controllers/library_controller')
    const ReadingProgress = () => import('#controllers/reading_progress_controller')
    const Annotations = () => import('#controllers/annotations_controller')
    router
      .group(() => {
        const financial = middleware.role({ allow: ['reader', 'admin', 'support'] })
        const checkout = middleware.role({ allow: ['reader', 'admin'] })
        const staff = middleware.role({ allow: ['admin', 'support'] })
        const admin = middleware.role({ allow: ['admin'] })
        const reader = middleware.role({ allow: ['reader'] })
        router.get('reports/sales', [Reports, 'sales']).use(admin)
        router.get('reports/sales.csv', [Reports, 'csv']).use(admin)
        router.get('reports/best-sellers', [Reports, 'bestSellers']).use(admin)
        router.get('reports/reading', [Reports, 'reading']).use(admin)
        router.get('reports/ratings', [Reports, 'ratings']).use(admin)
        router.get('library/:bookId/review', [Reviews, 'own']).use(reader)
        router.post('library/:bookId/review', [Reviews, 'store']).use(reader)
        router.patch('library/:bookId/review', [Reviews, 'update']).use(reader)
        router.delete('library/:bookId/review', [Reviews, 'destroy']).use(reader)
        router.get('reviews', [Reviews, 'index']).use(staff)
        router.post('reviews/:id/hide', [Reviews, 'hide']).use(staff)
        router.post('reviews/:id/restore', [Reviews, 'restore']).use(staff)
        router.get('orders', [Orders, 'index']).use(financial)
        router.get('orders/:id', [Orders, 'show']).use(financial)
        router.post('orders', [Orders, 'store']).use(checkout)
        router.post('orders/:id/simulate-payment', [Orders, 'simulate']).use(checkout)
        router.post('orders/:id/cancel', [Orders, 'cancel']).use(financial)
        router.post('orders/:id/refund', [Orders, 'refund']).use(staff)
        router.get('licenses', [Licenses, 'index']).use(staff)
        router.post('licenses/courtesy', [Licenses, 'courtesy']).use(admin)
        router.post('licenses/:id/revoke', [Licenses, 'revoke']).use(admin)
        router.get('library', [Library, 'index'])
        router.get('library/:bookId', [Library, 'show'])
        router.get('library/:bookId/progress', [ReadingProgress, 'show'])
        router.put('library/:bookId/progress', [ReadingProgress, 'save'])
        router.get('library/:bookId/annotations', [Annotations, 'index'])
        router.post('library/:bookId/annotations', [Annotations, 'store'])
        router.get('library/:bookId/annotations/:id', [Annotations, 'show'])
        router.put('library/:bookId/annotations/:id', [Annotations, 'update'])
        router
          .patch('library/:bookId/annotations/:id', [Annotations, 'update'])
          .as('annotations.partial_update')
        router.delete('library/:bookId/annotations/:id', [Annotations, 'destroy'])
        router.post('library/:bookId/access', [Library, 'access'])
        router.get('library/:bookId/file', [Library, 'file']).as('library.file')
      })
      .use(middleware.auth())

    router
      .group(() => {
        router.post('authors/:id/photo', [controllers.Authors, 'photo'])
        router.delete('authors/:id/photo', [controllers.Authors, 'removePhoto'])
        router.resource('authors', controllers.Authors).apiOnly()
        router.resource('categories', () => import('#controllers/categories_controller')).apiOnly()
        const BookMedia = () => import('#controllers/book_media_controller')
        router.get('books/upload-limits', [BookMedia, 'limits'])
        router.post('books/ebook-metadata', [BookMedia, 'metadata'])
        router.post('books/:id/cover', [BookMedia, 'cover'])
        router.delete('books/:id/cover', [BookMedia, 'removeCover'])
        router.post('books/:id/ebook', [BookMedia, 'ebook'])
        router.delete('books/:id/ebook', [BookMedia, 'removeEbook'])
        const Books = () => import('#controllers/books_controller')
        const admin = middleware.role({ allow: ['admin'] })
        router.post('books/:id/restore', [Books, 'restore'])
        router.post('books/:id/block-access', [Books, 'blockAccess']).use(admin)
        router.post('books/:id/unblock-access', [Books, 'unblockAccess']).use(admin)
        router.resource('books', Books).apiOnly()
      })
      .use(middleware.auth())
      .use(middleware.catalog())

    const Users = () => import('#controllers/users_controller')
    const UserAvatars = () => import('#controllers/user_avatars_controller')
    router
      .group(() => {
        router.resource('users', Users).apiOnly()
      })
      .use(middleware.auth())
      .use(middleware.role({ allow: ['admin'] }))
    router
      .group(() => {
        router.get('users/:id/avatar', [UserAvatars, 'show'])
        router.post('users/:id/avatar', [UserAvatars, 'store'])
        router.delete('users/:id/avatar', [UserAvatars, 'destroy'])
      })
      .use(middleware.auth())

    router
      .group(() => {
        router.post('signup', [controllers.NewAccount, 'store'])
        router.post('login', [controllers.AccessTokens, 'store']).use([loginIpThrottle, loginThrottle])
      })
      .prefix('auth')
      .as('auth')

    router
      .group(() => {
        router.get('profile', [controllers.Profile, 'show'])
        router.patch('profile', [controllers.Profile, 'update'])
        router.post('password', [controllers.Profile, 'password'])
        router.post('logout', [controllers.AccessTokens, 'destroy'])
      })
      .prefix('account')
      .as('profile')
      .use(middleware.auth())
  })
  .prefix('/api/v1')
