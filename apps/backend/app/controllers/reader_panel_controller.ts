import { readFile } from 'node:fs/promises'
import app from '@adonisjs/core/services/app'
import type { HttpContext } from '@adonisjs/core/http'

export default class ReaderPanelController {
  private async asset(response: HttpContext['response'], file: string, type: string) {
    const content = await readFile(app.publicPath(`leitor/${file}`), 'utf8')
    return response.header('Cache-Control', 'no-store').type(type).send(content)
  }

  index({ response }: HttpContext) {
    return this.asset(response, 'index.html', 'text/html; charset=utf-8')
  }

  styles({ response }: HttpContext) {
    return this.asset(response, 'styles.css', 'text/css; charset=utf-8')
  }

  script({ response }: HttpContext) {
    return this.asset(response, 'app.js', 'text/javascript; charset=utf-8')
  }

  epub({ response }: HttpContext) {
    return this.asset(response, 'epub-reader.js', 'text/javascript; charset=utf-8')
  }

  zip({ response }: HttpContext) {
    return this.asset(response, 'vendor/fflate-0.8.2.js', 'text/javascript; charset=utf-8')
  }
}
