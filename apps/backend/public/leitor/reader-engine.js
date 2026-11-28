/* global ePub */
globalThis.OrelhaReader = (() => {
  const clampPage = (position, total) =>
    Math.max(1, Math.min(total, Number.isInteger(Number(position)) ? Number(position) : 1))

  function protectChapter(document) {
    for (const node of document.querySelectorAll(
      'script, iframe, object, embed, form, base, meta[http-equiv]'
    ))
      node.remove()
    const namespace = document.documentElement.namespaceURI || 'http://www.w3.org/1999/xhtml'
    let head = document.getElementsByTagNameNS('*', 'head')[0]
    if (!head) {
      head = document.createElementNS(namespace, 'head')
      document.documentElement.prepend(head)
    }
    const meta = document.createElementNS(namespace, 'meta')
    meta.setAttribute('http-equiv', 'Content-Security-Policy')
    meta.setAttribute(
      'content',
      "default-src 'none'; script-src 'none'; style-src 'unsafe-inline' blob: data:; img-src blob: data:; font-src blob: data:; media-src blob: data:; connect-src 'none'; base-uri 'none'; form-action 'none'"
    )
    head.prepend(meta)
    for (const node of document.querySelectorAll('*')) {
      for (const attr of [...node.attributes]) {
        if (attr.name.toLowerCase().startsWith('on')) node.removeAttribute(attr.name)
      }
    }
  }

  async function pdf(options) {
    const assets = options.assetBase || '/leitor'
    const library = options.pdfLibrary || (await import(assets + '/engine/pdf.mjs'))
    if (options.signal?.aborted) throw new Error('Abertura cancelada.')
    library.GlobalWorkerOptions.workerSrc = assets + '/engine/pdf.worker.mjs'
    const task = library.getDocument({
      url: options.url,
      httpHeaders: options.headers,
      withCredentials: false,
      isEvalSupported: false,
      cMapUrl: assets + '/pdf-assets/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: assets + '/pdf-assets/standard_fonts/',
      wasmUrl: assets + '/pdf-assets/wasm/',
    })
    let document
    let destroyed = false
    let page = 1
    options.signal?.addEventListener(
      'abort',
      () => {
        destroyed = true
        void task.destroy()
      },
      { once: true }
    )
    try {
      document = await task.promise
      async function display(position) {
        if (destroyed) return
        page = clampPage(position, document.numPages)
        const leaf = await document.getPage(page)
        const initial = leaf.getViewport({ scale: 1 })
        const width = Math.max(250, Math.min(options.host.clientWidth - 16, 1000))
        const scale = width / initial.width
        const viewport = leaf.getViewport({ scale })
        const ratio = Math.min(globalThis.devicePixelRatio || 1, 2)
        const canvas = options.canvas
        canvas.width = Math.floor(viewport.width * ratio)
        canvas.height = Math.floor(viewport.height * ratio)
        canvas.style.width = `${viewport.width}px`
        canvas.style.height = `${viewport.height}px`
        await leaf.render({
          canvas,
          canvasContext: canvas.getContext('2d'),
          viewport,
          transform: ratio === 1 ? null : [ratio, 0, 0, ratio, 0, 0],
        }).promise
        if (!destroyed)
          options.onLocation({
            position: String(page),
            percentage: Number(((page / document.numPages) * 100).toFixed(2)),
            label: `Página ${page} de ${document.numPages}`,
            atStart: page === 1,
            atEnd: page === document.numPages,
            page,
            total: document.numPages,
          })
      }
      await display(options.position)
      return {
        next: () => display(page + 1),
        previous: () => display(page - 1),
        go: display,
        resize: () => display(page),
        chapters: [],
        destroy() {
          destroyed = true
          void task.destroy()
        },
      }
    } catch (error) {
      void task.destroy()
      throw error
    }
  }

  // Espera fontes e imagens do capítulo antes de o epub.js medir as colunas.
  // Tem teto de tempo para um recurso quebrado não travar a leitura.
  function settleLayout(contents) {
    const doc = contents.document
    const waits = []
    if (doc.fonts?.ready) waits.push(doc.fonts.ready)
    for (const img of doc.images || []) {
      if (!img.complete)
        waits.push(
          new Promise((resolve) => {
            img.addEventListener('load', resolve, { once: true })
            img.addEventListener('error', resolve, { once: true })
          })
        )
    }
    if (!waits.length) return undefined
    return Promise.race([
      Promise.all(waits).catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ])
  }

  // Largura inteira e par: evita scrollWidth arredondado para baixo, que
  // faz a última coluna do capítulo ficar de fora.
  function pageWidth(host) {
    const width = Math.floor(host.clientWidth / 2) * 2
    return width > 0 ? width : '100%'
  }

  async function epub(options) {
    if (options.signal?.aborted) throw new Error('Abertura cancelada.')
    let rendition
    let destroyed = false
    const height = options.fitHeight ? Math.max(120, options.host.clientHeight) : 520
    const book = ePub(undefined, {
      replacements: 'blobUrl',
      requestMethod: async (url) => {
        if (new URL(url, location.origin).href !== options.url)
          throw new Error('O leitor bloqueou uma origem inesperada.')
        const response = await fetch(options.url, {
          headers: options.headers,
          cache: 'no-store',
          redirect: 'error',
          signal: options.signal,
        })
        if (!response.ok)
          throw new Error(
            `Não foi possível abrir o EPUB (HTTP ${response.status}). Reabra o livro para renovar a URL.`
          )
        const bytes = new Uint8Array(await response.arrayBuffer())
        if (bytes.length > 20 * 1024 * 1024)
          throw new Error('O arquivo excede o limite de leitura.')
        return globalThis.OrelhaEpub.prepare(bytes).buffer
      },
    })
    book.spine.hooks.content.register(protectChapter)
    options.signal?.addEventListener(
      'abort',
      () => {
        destroyed = true
        rendition?.destroy()
        book.destroy()
      },
      { once: true }
    )
    try {
      await book.open(options.url, 'epub')
      if (destroyed) throw new Error('Abertura cancelada.')
      const width = pageWidth(options.host)
      rendition = book.renderTo(options.host, {
        width,
        height,
        flow: 'paginated',
        spread: 'none',
        allowScriptedContent: false,
        allowPopups: false,
      })
      rendition.hooks.content.register((contents) => {
        contents.document.addEventListener(
          'click',
          (event) => {
            if (event.target.closest('a')) event.preventDefault()
          },
          true
        )
        // Retornar a promise faz o epub.js esperar antes de medir/paginar.
        return settleLayout(contents)
      })
      function located(location) {
        if (destroyed || !location?.start?.cfi) return
        const start = location.start
        const total = Math.max(1, book.spine.length)
        const page = start.displayed?.page || 1
        const pages = start.displayed?.total || 1
        const percentage = location.atEnd
          ? 100
          : Math.min(100, ((start.index + (page - 1) / pages) / total) * 100)
        // Diagnóstico: no console, rode  OrelhaReaderDebug = true
        if (globalThis.OrelhaReaderDebug)
          console.log('[reader]', {
            index: start.index,
            start: start.displayed,
            end: location.end?.displayed,
            atStart: location.atStart,
            atEnd: location.atEnd,
          })
        options.onLocation({
          position: start.cfi,
          percentage: Number(percentage.toFixed(2)),
          label: `Capítulo ${start.index + 1} de ${total} · página ${page}`,
          atStart: location.atStart,
          atEnd: location.atEnd,
        })
      }
      rendition.on('relocated', located)
      const chapters = book.spine.spineItems.map((item, index) => ({
        value: item.href,
        title: `Capítulo ${index + 1}`,
      }))
      let target = options.position
      if (target && !target.startsWith('epubcfi(')) {
        const index = clampPage(target, chapters.length) - 1
        target = chapters[index]?.value
      }
      try {
        await rendition.display(target || undefined)
      } catch (error) {
        if (!target) throw error
        options.onWarning(
          'A posição antiga não pertence ao arquivo atual. A leitura começou no início.'
        )
        await rendition.display()
      }
      // Re-mede depois do primeiro display, já com o layout assentado.
      const settled = pageWidth(options.host)
      if (!destroyed && settled !== width) rendition.resize(settled, height)
      located(rendition.currentLocation())
      return {
        next: () => rendition.next(),
        previous: () => rendition.prev(),
        go: (target) => rendition.display(target),
        resize: () =>
          rendition.resize(pageWidth(options.host), options.host.clientHeight || height),
        chapters,
        destroy() {
          destroyed = true
          rendition?.destroy()
          book.destroy()
        },
      }
    } catch (error) {
      destroyed = true
      rendition?.destroy()
      book.destroy()
      throw error
    }
  }
  return {
    open: (options) => (options.format === 'pdf' ? pdf(options) : epub(options)),
    clampPage,
    protectChapter,
  }
})()
