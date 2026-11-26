/* eslint-disable prettier/prettier */
/// <reference path="../manifest.d.ts" />

import type { ExtractBody, ExtractErrorResponse, ExtractQuery, ExtractQueryForGet, ExtractRawResponse, ExtractResponse, Method, PathWithRegistry, PatternsByMethod, RouteWithRegistry } from '@tuyau/core/types'
import type { InferInput } from '@vinejs/vine/types'
import type { routes } from './index.ts'

export type ParamValue = string | number | bigint | boolean

export interface Registry {
  'drive.authors.serve': {
    methods: ["GET","HEAD"]
    pattern: '/uploads/authors/*'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { '*': ParamValue[] }
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'drive.bookCovers.serve': {
    methods: ["GET","HEAD"]
    pattern: '/uploads/book-covers/*'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { '*': ParamValue[] }
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'panel.index': {
    methods: ["GET","HEAD"]
    pattern: '/painel'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/panel_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/panel_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/panel_controller').default['index']>>>
    }
  }
  'panel.styles': {
    methods: ["GET","HEAD"]
    pattern: '/painel/styles.css'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/panel_controller').default['styles']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/panel_controller').default['styles']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/panel_controller').default['styles']>>>
    }
  }
  'panel.script': {
    methods: ["GET","HEAD"]
    pattern: '/painel/app.js'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/panel_controller').default['script']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/panel_controller').default['script']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/panel_controller').default['script']>>>
    }
  }
  'reader_panel.index': {
    methods: ["GET","HEAD"]
    pattern: '/leitor'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['index']>>>
    }
  }
  'reader_panel.styles': {
    methods: ["GET","HEAD"]
    pattern: '/leitor/styles.css'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['styles']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['styles']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['styles']>>>
    }
  }
  'reader_panel.script': {
    methods: ["GET","HEAD"]
    pattern: '/leitor/app.js'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['script']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['script']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['script']>>>
    }
  }
  'reader_panel.epub': {
    methods: ["GET","HEAD"]
    pattern: '/leitor/epub-reader.js'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['epub']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['epub']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['epub']>>>
    }
  }
  'reader_panel.zip': {
    methods: ["GET","HEAD"]
    pattern: '/leitor/fflate.js'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['zip']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['zip']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['zip']>>>
    }
  }
  'reader_panel.engine_asset': {
    methods: ["GET","HEAD"]
    pattern: '/leitor/engine/:asset'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { asset: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['engineAsset']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['engineAsset']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['engineAsset']>>>
    }
  }
  'reader_panel.pdf_asset': {
    methods: ["GET","HEAD"]
    pattern: '/leitor/pdf-assets/:group/:asset'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { group: ParamValue; asset: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['pdfAsset']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['pdfAsset']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reader_panel_controller').default['pdfAsset']>>>
    }
  }
  'reviews.public_index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/catalog/books/:id/reviews'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/review').reviewPageValidator)>|InferInput<(typeof import('#validators/review').reviewIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['publicIndex']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['publicIndex']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['publicIndex']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'catalog.authors': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/catalog/authors'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalog_controller').default['authors']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalog_controller').default['authors']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalog_controller').default['authors']>>>
    }
  }
  'catalog.categories': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/catalog/categories'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalog_controller').default['categories']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalog_controller').default['categories']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalog_controller').default['categories']>>>
    }
  }
  'readers.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/readers/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/user_management').userIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/readers_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/readers_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/readers_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'public_avatars.public_show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/readers/:id/avatar'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/user_management').userIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/user_avatars_controller').default['publicShow']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/user_avatars_controller').default['publicShow']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/user_avatars_controller').default['publicShow']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'catalog.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/catalog/books'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalog_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalog_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalog_controller').default['index']>>>
    }
  }
  'catalog.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/catalog/books/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalog_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalog_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalog_controller').default['show']>>>
    }
  }
  'reports.sales': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/reports/sales'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/report').salesReportValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['sales']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['sales']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['sales']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'reports.csv': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/reports/sales.csv'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/report').salesReportValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['csv']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['csv']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['csv']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'reports.best_sellers': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/reports/best-sellers'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/report').salesReportValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['bestSellers']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['bestSellers']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['bestSellers']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'reports.reading': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/reports/reading'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['reading']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['reading']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['reading']>>>
    }
  }
  'reports.ratings': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/reports/ratings'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/report').ratingReportValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['ratings']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['ratings']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['ratings']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'reviews.own': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/library/:bookId/review'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { bookId: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/review').reviewBookValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['own']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['own']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['own']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'reviews.store': {
    methods: ["POST"]
    pattern: '/api/v1/library/:bookId/review'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/review').createReviewValidator)>>
      paramsTuple: [ParamValue]
      params: { bookId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/review').createReviewValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'reviews.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/library/:bookId/review'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/review').updateReviewValidator)>>
      paramsTuple: [ParamValue]
      params: { bookId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/review').updateReviewValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'reviews.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/library/:bookId/review'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { bookId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['destroy']>>>
    }
  }
  'reviews.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/reviews'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/review').listReviewsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'reviews.hide': {
    methods: ["POST"]
    pattern: '/api/v1/reviews/:id/hide'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/review').hideReviewValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/review').hideReviewValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['hide']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['hide']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['hide']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'reviews.restore': {
    methods: ["POST"]
    pattern: '/api/v1/reviews/:id/restore'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['restore']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['restore']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['restore']>>>
    }
  }
  'orders.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/orders'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/commerce').listOrdersValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'orders.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/orders/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/commerce').commerceIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'orders.store': {
    methods: ["POST"]
    pattern: '/api/v1/orders'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/commerce').createOrderValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/commerce').createOrderValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'orders.simulate': {
    methods: ["POST"]
    pattern: '/api/v1/orders/:id/simulate-payment'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/commerce').simulatePaymentValidator)>|InferInput<(typeof import('#validators/commerce').commerceIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/commerce').simulatePaymentValidator)>|InferInput<(typeof import('#validators/commerce').commerceIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['simulate']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['simulate']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['simulate']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'orders.cancel': {
    methods: ["POST"]
    pattern: '/api/v1/orders/:id/cancel'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/commerce').commerceIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/commerce').commerceIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['cancel']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['cancel']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['cancel']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'orders.refund': {
    methods: ["POST"]
    pattern: '/api/v1/orders/:id/refund'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/commerce').refundValidator)>|InferInput<(typeof import('#validators/commerce').commerceIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/commerce').refundValidator)>|InferInput<(typeof import('#validators/commerce').commerceIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['refund']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['refund']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['refund']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'licenses.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/licenses'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/commerce').listLicensesValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/licenses_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/licenses_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/licenses_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'licenses.courtesy': {
    methods: ["POST"]
    pattern: '/api/v1/licenses/courtesy'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/commerce').courtesyValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/commerce').courtesyValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/licenses_controller').default['courtesy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/licenses_controller').default['courtesy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/licenses_controller').default['courtesy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'licenses.revoke': {
    methods: ["POST"]
    pattern: '/api/v1/licenses/:id/revoke'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/commerce').commerceIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/commerce').commerceIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/licenses_controller').default['revoke']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/licenses_controller').default['revoke']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/licenses_controller').default['revoke']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'library.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/library'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/library_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/library_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/library_controller').default['index']>>>
    }
  }
  'library.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/library/:bookId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { bookId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/library_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/library_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/library_controller').default['show']>>>
    }
  }
  'reading_progress.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/library/:bookId/progress'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { bookId: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/reading_progress').readingProgressBookValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reading_progress_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reading_progress_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reading_progress_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'reading_progress.save': {
    methods: ["PUT"]
    pattern: '/api/v1/library/:bookId/progress'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/reading_progress').saveReadingProgressValidator)>|InferInput<(typeof import('#validators/reading_progress').readingProgressBookValidator)>>
      paramsTuple: [ParamValue]
      params: { bookId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/reading_progress').saveReadingProgressValidator)>|InferInput<(typeof import('#validators/reading_progress').readingProgressBookValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reading_progress_controller').default['save']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reading_progress_controller').default['save']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reading_progress_controller').default['save']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'annotations.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/library/:bookId/annotations'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { bookId: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/annotation').listAnnotationsValidator)>|InferInput<(typeof import('#validators/annotation').annotationBookValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'annotations.store': {
    methods: ["POST"]
    pattern: '/api/v1/library/:bookId/annotations'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/annotation').createAnnotationValidator)>|InferInput<(typeof import('#validators/annotation').annotationBookValidator)>>
      paramsTuple: [ParamValue]
      params: { bookId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/annotation').createAnnotationValidator)>|InferInput<(typeof import('#validators/annotation').annotationBookValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'annotations.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/library/:bookId/annotations/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { bookId: ParamValue; id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/annotation').annotationIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'annotations.update': {
    methods: ["PUT"]
    pattern: '/api/v1/library/:bookId/annotations/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/annotation').updateAnnotationValidator)>|InferInput<(typeof import('#validators/annotation').annotationIdValidator)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { bookId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/annotation').updateAnnotationValidator)>|InferInput<(typeof import('#validators/annotation').annotationIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'annotations.partial_update': {
    methods: ["PATCH"]
    pattern: '/api/v1/library/:bookId/annotations/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/annotation').updateAnnotationValidator)>|InferInput<(typeof import('#validators/annotation').annotationIdValidator)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { bookId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/annotation').updateAnnotationValidator)>|InferInput<(typeof import('#validators/annotation').annotationIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'annotations.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/library/:bookId/annotations/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/annotation').annotationIdValidator)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { bookId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/annotation').annotationIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['destroy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/annotations_controller').default['destroy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'library.access': {
    methods: ["POST"]
    pattern: '/api/v1/library/:bookId/access'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { bookId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/library_controller').default['access']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/library_controller').default['access']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/library_controller').default['access']>>>
    }
  }
  'library.file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/library/:bookId/file'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { bookId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/library_controller').default['file']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/library_controller').default['file']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/library_controller').default['file']>>>
    }
  }
  'authors.photo': {
    methods: ["POST"]
    pattern: '/api/v1/authors/:id/photo'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/author').authorPhotoValidator)>|InferInput<(typeof import('#validators/author').authorIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/author').authorPhotoValidator)>|InferInput<(typeof import('#validators/author').authorIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['photo']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['photo']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['photo']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'authors.remove_photo': {
    methods: ["DELETE"]
    pattern: '/api/v1/authors/:id/photo'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/author').authorIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/author').authorIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['removePhoto']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['removePhoto']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['removePhoto']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'authors.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/authors'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/author').listAuthorsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'authors.store': {
    methods: ["POST"]
    pattern: '/api/v1/authors'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/author').createAuthorValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/author').createAuthorValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'authors.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/authors/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/author').authorIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'authors.update': {
    methods: ["PUT","PATCH"]
    pattern: '/api/v1/authors/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/author').updateAuthorValidator)>|InferInput<(typeof import('#validators/author').authorIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/author').updateAuthorValidator)>|InferInput<(typeof import('#validators/author').authorIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'authors.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/authors/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/author').authorIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/author').authorIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['destroy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/authors_controller').default['destroy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'categories.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/categories'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/category').listCategoriesValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'categories.store': {
    methods: ["POST"]
    pattern: '/api/v1/categories'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/category').createCategoryValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/category').createCategoryValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'categories.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/categories/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/category').categoryIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'categories.update': {
    methods: ["PUT","PATCH"]
    pattern: '/api/v1/categories/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/category').updateCategoryValidator)>|InferInput<(typeof import('#validators/category').categoryIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/category').updateCategoryValidator)>|InferInput<(typeof import('#validators/category').categoryIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'categories.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/categories/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/category').categoryIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/category').categoryIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['destroy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['destroy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'book_media.limits': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/books/upload-limits'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['limits']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['limits']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['limits']>>>
    }
  }
  'book_media.metadata': {
    methods: ["POST"]
    pattern: '/api/v1/books/ebook-metadata'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/book').bookEbookValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/book').bookEbookValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['metadata']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['metadata']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['metadata']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'book_media.cover': {
    methods: ["POST"]
    pattern: '/api/v1/books/:id/cover'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['cover']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['cover']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['cover']>>>
    }
  }
  'book_media.remove_cover': {
    methods: ["DELETE"]
    pattern: '/api/v1/books/:id/cover'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['removeCover']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['removeCover']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['removeCover']>>>
    }
  }
  'book_media.ebook': {
    methods: ["POST"]
    pattern: '/api/v1/books/:id/ebook'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['ebook']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['ebook']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['ebook']>>>
    }
  }
  'book_media.remove_ebook': {
    methods: ["DELETE"]
    pattern: '/api/v1/books/:id/ebook'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['removeEbook']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['removeEbook']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/book_media_controller').default['removeEbook']>>>
    }
  }
  'books.restore': {
    methods: ["POST"]
    pattern: '/api/v1/books/:id/restore'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/books_controller').default['restore']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/books_controller').default['restore']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/books_controller').default['restore']>>>
    }
  }
  'books.block_access': {
    methods: ["POST"]
    pattern: '/api/v1/books/:id/block-access'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/book').blockBookAccessValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/book').blockBookAccessValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/books_controller').default['blockAccess']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/books_controller').default['blockAccess']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/books_controller').default['blockAccess']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'books.unblock_access': {
    methods: ["POST"]
    pattern: '/api/v1/books/:id/unblock-access'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/books_controller').default['unblockAccess']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/books_controller').default['unblockAccess']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/books_controller').default['unblockAccess']>>>
    }
  }
  'books.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/books'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/book').listBooksValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/books_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/books_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/books_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'books.store': {
    methods: ["POST"]
    pattern: '/api/v1/books'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/book').createBookValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/book').createBookValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/books_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/books_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/books_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'books.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/books/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/book').bookIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/books_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/books_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/books_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'books.update': {
    methods: ["PUT","PATCH"]
    pattern: '/api/v1/books/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/book').updateBookValidator)>|InferInput<(typeof import('#validators/book').bookIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/book').updateBookValidator)>|InferInput<(typeof import('#validators/book').bookIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/books_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/books_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/books_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'books.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/books/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/book').bookIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/book').bookIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/books_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/books_controller').default['destroy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/books_controller').default['destroy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'users.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/users'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/user_management').listUsersValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/users_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/users_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/users_controller').default['index']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'users.store': {
    methods: ["POST"]
    pattern: '/api/v1/users'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user_management').createUserValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user_management').createUserValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/users_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/users_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/users_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'users.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/users/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/user_management').userIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/users_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/users_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/users_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'users.update': {
    methods: ["PUT","PATCH"]
    pattern: '/api/v1/users/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user_management').updateUserValidator)>|InferInput<(typeof import('#validators/user_management').userIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/user_management').updateUserValidator)>|InferInput<(typeof import('#validators/user_management').userIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/users_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/users_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/users_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'users.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/users/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user_management').userIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/user_management').userIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/users_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/users_controller').default['destroy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/users_controller').default['destroy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'user_avatars.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/users/:id/avatar'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/user_management').userIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/user_avatars_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/user_avatars_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/user_avatars_controller').default['show']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'user_avatars.store': {
    methods: ["POST"]
    pattern: '/api/v1/users/:id/avatar'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user_management').userAvatarValidator)>|InferInput<(typeof import('#validators/user_management').userIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/user_management').userAvatarValidator)>|InferInput<(typeof import('#validators/user_management').userIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/user_avatars_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/user_avatars_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/user_avatars_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'user_avatars.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/users/:id/avatar'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user_management').userIdValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/user_management').userIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/user_avatars_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/user_avatars_controller').default['destroy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/user_avatars_controller').default['destroy']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'auth.new_account.store': {
    methods: ["POST"]
    pattern: '/api/v1/auth/signup'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').signupValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').signupValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'auth.access_tokens.store': {
    methods: ["POST"]
    pattern: '/api/v1/auth/login'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').loginValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').loginValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/access_tokens_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/access_tokens_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/access_tokens_controller').default['store']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'profile.profile.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/profile'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
    }
  }
  'profile.profile.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/account/profile'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user_management').updateProfileValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user_management').updateProfileValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'profile.profile.password': {
    methods: ["POST"]
    pattern: '/api/v1/account/password'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user_management').changePasswordValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user_management').changePasswordValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['password']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['password']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['password']>>> | { status: 422; response: { code: 'VALIDATION_ERROR'; message: string; fields: import('@vinejs/vine/types').SimpleError[] } }
    }
  }
  'profile.access_tokens.destroy': {
    methods: ["POST"]
    pattern: '/api/v1/account/logout'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/access_tokens_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/access_tokens_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/access_tokens_controller').default['destroy']>>>
    }
  }
}

export namespace Route {
  export type Request<Name extends keyof typeof routes> = RouteWithRegistry.Request<typeof routes, Name>
  export type Response<Name extends keyof typeof routes> = RouteWithRegistry.Response<typeof routes, Name>
  export type Params<Name extends keyof typeof routes> = RouteWithRegistry.Params<typeof routes, Name>
  export type Body<Name extends keyof typeof routes> = RouteWithRegistry.Body<typeof routes, Name>
  export type Query<Name extends keyof typeof routes> = RouteWithRegistry.Query<typeof routes, Name>
  export type Error<Name extends keyof typeof routes> = RouteWithRegistry.Error<typeof routes, Name>
}

export namespace Path {
  export type Request<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Request<typeof routes, M, P>
  export type Response<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Response<typeof routes, M, P>
  export type Params<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Params<typeof routes, M, P>
  export type Body<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Body<typeof routes, M, P>
  export type Query<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Query<typeof routes, M, P>
  export type Error<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Error<typeof routes, M, P>
}
