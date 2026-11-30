/* global ePub */
globalThis.OrelhaReader = (() => {
  const clampPage = (position, total) =>
    Math.max(1, Math.min(total, Number.isInteger(Number(position)) ? Number(position) : 1))

  function pdfAnchor(position) {
    const match = /^(?:page:)?([1-9]\d*)(?::text:(\d+))?$/.exec(String(position))
    if (!match) return null
    const page = Number(match[1])
    const offset = match[2] === undefined ? null : Number(match[2])
    return Number.isSafeInteger(page) && (offset === null || Number.isSafeInteger(offset))
      ? { page, offset }
      : null
  }

  function selectedRange(selection, root) {
    if (!selection?.rangeCount || selection.isCollapsed) return null
    const range = selection.getRangeAt(0)
    if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null
    const text = range.toString().trim()
    return text && text.length <= 10000 ? { range, text } : null
  }

  function watchSelection(doc, capture, publish, signal) {
    doc.addEventListener('selectionchange', () => {
      const selection = doc.getSelection()
      if (selection?.rangeCount && !selection.isCollapsed) publish(capture(selection))
      else if (doc.hasFocus()) publish(null)
    }, { signal })
    doc.addEventListener('pointerdown', (event) => {
      if (!event.defaultPrevented) publish(null)
    }, { signal })
  }

  function pdfHighlightRange(layer, page, item) {
    const from = pdfAnchor(item.startPosition)
    const to = pdfAnchor(item.endPosition)
    if (from?.page !== page || to?.page !== page) return null

    const doc = layer.ownerDocument
    const range = doc.createRange()
    if (from.offset === null && to.offset === null) {
      range.selectNodeContents(layer)
      return range
    }
    if (from.offset === null || to.offset === null || from.offset >= to.offset) return null
    const walker = doc.createTreeWalker(layer, NodeFilter.SHOW_TEXT)
    let offset = 0
    let foundStart = false
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const end = offset + node.length
      if (!foundStart && from.offset < end) {
        range.setStart(node, from.offset - offset)
        foundStart = true
      }
      if (foundStart && to.offset <= end) {
        range.setEnd(node, to.offset - offset)
        return range
      }
      offset = end
    }
    return null
  }

  async function epubHighlightRange(book, item) {
    const start = item.startPosition
    const end = item.endPosition
    if (!start.startsWith('epubcfi(') || !end?.startsWith('epubcfi(')) return null
    const section = book.spine.get(start)
    if (!section || section !== book.spine.get(end)) return null
    const range = await book.getRange(start)
    if (start !== end) {
      const last = await book.getRange(end)
      if (range.startContainer.ownerDocument !== last.endContainer.ownerDocument) return null
      range.setEnd(last.endContainer, last.endOffset)
    }
    return range.collapsed ? null : start === end ? start : section.cfiFromRange(range)
  }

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
    const { textLayer, highlightsLayer, onSelection } = options
    let textTask
    let highlights = []
    let textReady = false

    function paintHighlights() {
      if (!highlightsLayer) return
      highlightsLayer.replaceChildren()
      if (!textReady) return
      const origin = highlightsLayer.getBoundingClientRect()
      const parts = highlightsLayer.ownerDocument.createDocumentFragment()
      for (const item of highlights) {
        const range = pdfHighlightRange(textLayer, page, item)
        if (!range) continue
        const seen = new Set()
        for (const rect of range.getClientRects()) {
          if (!rect.width || !rect.height) continue
          const left = rect.left - origin.left
          const top = rect.top - origin.top
          const key = [left, top, rect.width, rect.height].join(':')
          if (seen.has(key)) continue
          seen.add(key)
          const mark = highlightsLayer.ownerDocument.createElement('span')
          Object.assign(mark.style, {
            left: left + 'px', top: top + 'px', width: rect.width + 'px', height: rect.height + 'px',
            backgroundColor: item.color,
          })
          parts.append(mark)
        }
      }
      highlightsLayer.append(parts)
    }

    if (textLayer && onSelection) {
      const doc = textLayer.ownerDocument
      watchSelection(doc, (selection) => {
        const excerpt = textReady && selectedRange(selection, textLayer)
        if (!excerpt) return null
        const { range, text } = excerpt
        const prefix = doc.createRange()
        prefix.selectNodeContents(textLayer)
        prefix.setEnd(range.startContainer, range.startOffset)
        const raw = range.toString()
        const start = prefix.toString().length + raw.length - raw.trimStart().length
        return {
          startPosition: 'page:' + page + ':text:' + start,
          endPosition: 'page:' + page + ':text:' + (start + text.length),
          highlightedText: text,
        }
      }, onSelection, options.signal)
    }
    options.signal?.addEventListener(
      'abort',
      () => {
        destroyed = true
        textTask?.cancel()
        void task.destroy()
      },
      { once: true }
    )
    try {
      document = await task.promise
      async function display(position) {
        if (destroyed) return
        page = clampPage(pdfAnchor(position)?.page, document.numPages)
        textReady = false
        onSelection?.(null)
        textLayer?.replaceChildren()
        paintHighlights()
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
        if (textLayer && !destroyed) {
          try {
            textLayer.style.setProperty('--total-scale-factor', String(viewport.scale * viewport.userUnit))
            textTask = new library.TextLayer({
              textContentSource: leaf.streamTextContent(), container: textLayer, viewport,
            })
            await textTask.render()
            textReady = !destroyed
            paintHighlights()
          } catch {
            textLayer.replaceChildren()
          }
        }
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
        async go(target, highlight) {
          await display(target)
          if (!textLayer || destroyed) return
          const range = highlight && textReady && pdfHighlightRange(textLayer, page, highlight)
          const rect = range && Array.from(range.getClientRects()).find((box) => box.width && box.height)
          options.host.scrollTop = rect
            ? options.host.scrollTop + rect.top - options.host.getBoundingClientRect().top - 24
            : 0
        },
        resize: () => display(page),
        setHighlights(items) {
          highlights = items
          paintHighlights()
        },
        clearSelection() {
          textLayer?.ownerDocument.getSelection()?.removeAllRanges()
          onSelection?.(null)
        },
        chapters: [],
        destroy() {
          destroyed = true
          textTask?.cancel()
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
    let appearance = options.appearance
    const chapterStyles = new WeakMap()
    function styleChapter(doc) {
      if (!appearance) return
      let style = chapterStyles.get(doc)
      if (!style) {
        style = doc.createElementNS(doc.documentElement.namespaceURI, 'style')
        chapterStyles.set(doc, style)
        doc.getElementsByTagNameNS('*', 'head')[0]?.append(style)
      }
      const { background, ink, selection, size, spacing } = appearance
      style.textContent =
        'html{background:' + background + '!important;color:' + ink + '!important;font-size:' + size + 'px!important}' +
        'body{background:transparent!important;color:' + ink + '!important;font: ' + size + 'px/' + spacing + ' Georgia,serif!important}' +
        ':where(p,li,dt,dd,blockquote){font-size:1rem!important;line-height:' + spacing + '!important}' +
        ':where(article,aside,blockquote,dd,div,dt,figcaption,h1,h2,h3,h4,h5,h6,li,p,section,span,table,td,th,tr)' +
        '{color:inherit!important;background-color:transparent!important}' +
        '::selection{background:' + selection + ';color:' + ink + '}'
    }
    book.spine.hooks.content.register(protectChapter)
    if (appearance) book.spine.hooks.content.register(styleChapter)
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
      const selectionDocuments = new WeakSet()
      rendition.hooks.content.register((contents) => {
        if (options.onSelection && !selectionDocuments.has(contents.document)) {
          selectionDocuments.add(contents.document)
          watchSelection(contents.document, (selection) => {
            const excerpt = selectedRange(selection, contents.document.body)
            if (!excerpt) return null
            try {
              const cfi = contents.cfiFromRange(excerpt.range)
              return { startPosition: cfi, endPosition: cfi, highlightedText: excerpt.text }
            } catch {
              return null
            }
          }, options.onSelection, options.signal)
          if (options.onKeyDown) {
            contents.document.addEventListener('keydown', options.onKeyDown, { signal: options.signal })
          }
        }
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
      let visibleRange
      function located(location) {
        if (destroyed || !location?.start?.cfi) return
        visibleRange = location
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
          sectionPage: page,
          sectionTotal: pages,
          atStart: location.atStart,
          atEnd: location.atEnd,
        })
      }
      rendition.on('relocated', located)
      const chapters = book.spine.spineItems.map((item, index) => ({
        value: item.href,
        title: `Capítulo ${index + 1}`,
      }))
      function getContents() {
        const entries = []
        function collect(items) {
          for (const item of items ?? []) {
            if (item.href && item.label?.trim() && book.spine.get(item.href)) {
              entries.push({ value: item.href, title: item.label.trim() })
            }
            collect(item.subitems)
          }
        }
        collect(book.navigation?.toc)
        return entries.length ? entries : chapters
      }
      let readingAnchor
      let target = options.position
      if (target && !target.startsWith('epubcfi(')) {
        const index = clampPage(target, chapters.length) - 1
        target = chapters[index]?.value
      }
      try {
        await rendition.display(target || undefined)
        if (target?.startsWith('epubcfi(')) readingAnchor = target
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
      let readerWidth = settled
      let readerHeight = height
      let highlightVersion = 0
      const applied = new Map()
      const cfi = new ePub.CFI()
      return {
        async setAppearance(value) {
          if (destroyed) return
          appearance = value
          // Atualiza também os capítulos já carregados antes de o epub.js medir as colunas.
          for (const section of book.spine.spineItems) {
            if (section.document) styleChapter(section.document)
          }
          readingAnchor ??= visibleRange?.start?.cfi
          rendition.clear()
          await rendition.display(readingAnchor)
          await rendition.reportLocation()
        },
        getContents,
        containsPosition(position) {
          const start = visibleRange?.start?.cfi
          const end = visibleRange?.end?.cfi
          if (position === start) return true
          if (!end || !position.startsWith('epubcfi(')) return false
          try {
            return cfi.compare(start, position) <= 0 && cfi.compare(position, end) <= 0
          } catch {
            return false
          }
        },
        async setHighlights(items) {
          const version = ++highlightVersion
          const next = new Map()
          for (const item of items) {
            if (destroyed || version !== highlightVersion) return
            try {
              const range = await epubHighlightRange(book, item)
              if (range && !next.has(range)) next.set(range, item.color)
            } catch {
              // Marks on a replaced edition may refer to missing text.
            }
          }
          if (destroyed || version !== highlightVersion) return
          for (const [range, color] of applied) {
            if (next.get(range) === color) continue
            rendition.annotations.remove(range, 'highlight')
            applied.delete(range)
          }
          for (const [range, color] of next) {
            if (applied.get(range) === color) continue
            rendition.annotations.highlight(range, undefined, undefined, 'orelha-epub-highlight', {
              fill: color, 'fill-opacity': '0.4', 'pointer-events': 'none',
            })
            applied.set(range, color)
          }
        },
        clearSelection() {
          for (const contents of rendition.getContents()) contents.document.getSelection()?.removeAllRanges()
          options.onSelection?.(null)
        },
        next() {
          readingAnchor = undefined
          return rendition.next()
        },
        previous() {
          readingAnchor = undefined
          return rendition.prev()
        },
        go(target) {
          readingAnchor = typeof target === 'string' && target.startsWith('epubcfi(') ? target : undefined
          return rendition.display(target)
        },
        resize() {
          const width = pageWidth(options.host)
          const hostHeight = options.host.clientHeight || height
          if (!options.onSelection) return rendition.resize(width, hostHeight)
          if (width === readerWidth && hostHeight === readerHeight) return
          readerWidth = width
          readerHeight = hostHeight
          return new Promise((resolve) => {
            const complete = () => {
              clearTimeout(timeout)
              rendition.off('relocated', complete)
              resolve()
            }
            const timeout = setTimeout(complete, 1500)
            rendition.on('relocated', complete)
            readingAnchor ??= visibleRange?.start?.cfi
            rendition.resize(width, hostHeight, readingAnchor)
          })
        },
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
    pdfAnchor,
    protectChapter,
  }
})()
