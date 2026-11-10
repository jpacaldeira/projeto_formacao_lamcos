import { configApp } from '@adonisjs/eslint-config'
export default configApp({
  ignores: ['database/schema.ts', 'public/leitor/vendor/**'],
})
