import type Category from '#models/category'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class CategoryTransformer extends BaseTransformer<Category> {
  async toObject() {
    return this.pick(this.resource, [
      'id',
      'name',
      'slug',
      'description',
      'parentId',
      'displayOrder',
    ])
  }
}
