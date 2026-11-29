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

  mobile({ response }: HttpContext) {
    response.header('X-Frame-Options', 'SAMEORIGIN').header(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data: blob:; worker-src 'self' blob:; frame-src 'self' blob:; connect-src 'self' blob: data:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'"
    )
    return this.asset(response, 'mobile.html', 'text/html; charset=utf-8')
  }

  mobileScript({ response }: HttpContext) {
    return this.asset(response, 'mobile.js', 'text/javascript; charset=utf-8')
  }

  mobileAnnotations({ response }: HttpContext) {
    return this.asset(response, 'mobile-annotations.js', 'text/javascript; charset=utf-8')
  }

  mobileStyles({ response }: HttpContext) {
    return this.asset(response, 'mobile.css', 'text/css; charset=utf-8')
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

  async engineAsset({ params, response }: HttpContext) {
    const assets: Record<string, string> = {
      'reader-engine.js': 'reader-engine.js',
      'pdf.mjs': 'vendor/pdf.mjs',
      'pdf.worker.mjs': 'vendor/pdf.worker.mjs',
      'pdf.renderer.mjs': 'vendor/pdf.renderer.mjs',
      'epub.min.js': 'vendor/epub.min.js',
      'jszip.min.js': 'vendor/jszip.min.js',
    }
    const file = assets[params.asset]
    if (!file) return response.notFound()
    return this.asset(response, file, 'text/javascript; charset=utf-8')
  }

  async pdfAsset({ params, response }: HttpContext) {
    if (
      !['cmaps', 'standard_fonts', 'wasm'].includes(params.group) ||
      !/^[a-zA-Z0-9][a-zA-Z0-9_.-]*\.(bcmap|pfb|ttf|wasm)$/.test(params.asset)
    )
      return response.notFound()
    try {
      const content = await readFile(
        app.publicPath(`leitor/vendor/pdf-assets/${params.group}/${params.asset}`)
      )
      return response
        .type(params.asset.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream')
        .send(content)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return response.notFound()
      throw error
    }
  }
}
