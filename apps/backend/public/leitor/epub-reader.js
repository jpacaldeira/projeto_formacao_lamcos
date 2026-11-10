/* global fflate */
// O EPUB é lido como XML e exibido como texto: nenhum HTML do arquivo entra na página.
globalThis.OrelhaEpub = (() => {
  function resolvePath(base, href) {
    if (!href || /[\\\u0000-\u001f]/.test(href)) throw new Error('Caminho de capítulo inválido.')
    const url = new URL(href, `https://epub.invalid/${base}`)
    if (url.origin !== 'https://epub.invalid')
      throw new Error('Recursos externos não são abertos pelo leitor.')
    return decodeURIComponent(url.pathname.slice(1))
  }

  function unpack(bytes) {
    let count = 0
    let total = 0
    const files = fflate.unzipSync(bytes, {
      filter(file) {
        if (++count > 1000) throw new Error('O EPUB tem arquivos demais para a prévia simples.')
        if (!/\.(xml|opf|xhtml|html|htm)$/i.test(file.name)) return false
        if (file.compression === 0 && file.size !== file.originalSize)
          throw new Error('O EPUB informa tamanhos inconsistentes para um arquivo interno.')
        const size = Math.max(file.size, file.originalSize)
        total += size
        if (size > 2 * 1024 * 1024 || total > 16 * 1024 * 1024)
          throw new Error('O texto do EPUB excede o limite da prévia. Use o download.')
        return true
      },
    })
    let extracted = 0
    for (const file of Object.values(files)) {
      extracted += file.length
      if (file.length > 2 * 1024 * 1024 || extracted > 16 * 1024 * 1024)
        throw new Error('O texto extraído do EPUB excede o limite da prévia.')
    }
    return files
  }

  function xml(files, path) {
    if (!Object.hasOwn(files, path))
      throw new Error('Capítulo ou estrutura não encontrada no EPUB.')
    let source = new TextDecoder('utf-8', { fatal: true }).decode(files[path])
    if (/<!ENTITY|<!DOCTYPE[^>]*\[/i.test(source))
      throw new Error('Este EPUB usa uma estrutura não suportada pela prévia simples.')
    source = source.replace(/<!DOCTYPE[^>]*>/gi, '')
    const document = new DOMParser().parseFromString(source, 'application/xhtml+xml')
    if (document.getElementsByTagName('parsererror').length)
      throw new Error('Não foi possível interpretar o XML do EPUB.')
    return document
  }

  function chapters(bytes) {
    const files = unpack(bytes)
    const container = xml(files, 'META-INF/container.xml')
    const root = container.getElementsByTagNameNS('*', 'rootfile')[0]?.getAttribute('full-path')
    const packagePath = resolvePath('', root)
    const document = xml(files, packagePath)
    const manifest = new Map(
      [...document.getElementsByTagNameNS('*', 'item')].map((item) => [
        item.getAttribute('id'),
        item,
      ])
    )
    const spine = [...document.getElementsByTagNameNS('*', 'itemref')]
    if (!spine.length) throw new Error('Este EPUB não possui capítulos de leitura.')
    if (spine.length > 500) throw new Error('O EPUB tem capítulos demais para a prévia simples.')
    const seen = new Set()
    let textSize = 0
    return spine
      .filter((item) => item.getAttribute('linear') !== 'no')
      .map((item, index) => {
        const entry = manifest.get(item.getAttribute('idref'))
        if (
          !entry ||
          !['application/xhtml+xml', 'text/html'].includes(entry.getAttribute('media-type'))
        )
          throw new Error('Um capítulo usa formato não suportado. Use o download do EPUB.')
        const path = resolvePath(packagePath, entry.getAttribute('href'))
        if (seen.has(path))
          throw new Error('O EPUB repete capítulos na estrutura de leitura. Use o download.')
        seen.add(path)
        const chapter = xml(files, path)
        const body = chapter.getElementsByTagNameNS('*', 'body')[0]
        if (!body) throw new Error('Capítulo sem texto de leitura.')
        for (const node of [...body.querySelectorAll('script, style, iframe, object, embed')])
          node.remove()
        const blocks = [...body.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, pre')].filter(
          (node) => !node.parentElement?.closest('p, li, pre')
        )
        const text = (
          blocks.length ? blocks.map((node) => node.textContent).join('\n\n') : body.textContent
        ).trim()
        textSize += text.length
        if (textSize > 16 * 1024 * 1024)
          throw new Error('O texto dos capítulos excede o limite da prévia.')
        const title =
          body.querySelector('h1, h2, h3')?.textContent?.trim() || `Capítulo ${index + 1}`
        return { title, text }
      })
  }
  function prepare(bytes) {
    // Reconstruir o ZIP limita também o trabalho posterior do JSZip: nenhum tamanho
    // falsificado do arquivo original é reutilizado para descompressão no leitor.
    chapters(bytes)
    let total = 0
    let count = 0
    const files = fflate.unzipSync(bytes, {
      filter(file) {
        if (
          ++count > 1000 ||
          /(^\/|\\|\u0000)/.test(file.name) ||
          file.name.split('/').includes('..')
        )
          throw new Error('O EPUB contém caminhos ou quantidade de arquivos não suportados.')
        if (file.compression === 0 && file.size !== file.originalSize)
          throw new Error('Tamanhos ZIP inconsistentes.')
        const size = Math.max(file.size, file.originalSize)
        total += size
        if (size > 20 * 1024 * 1024 || total > 64 * 1024 * 1024)
          throw new Error('O EPUB descompactado excede o limite de leitura.')
        return true
      },
    })
    return fflate.zipSync(files, { level: 0 })
  }
  return { chapters, unpack, resolvePath, prepare }
})()
