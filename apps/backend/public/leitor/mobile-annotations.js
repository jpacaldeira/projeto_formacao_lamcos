/* global OrelhaReader */
globalThis.OrelhaAnnotations = (() => {
  const open = document.querySelector('#annotations-open')
  const dialog = document.querySelector('#annotations')
  const close = document.querySelector('#annotations-close')
  const bookmark = document.querySelector('#bookmark')
  const highlight = document.querySelector('#highlight')
  const notice = document.querySelector('#annotation-status')
  const inlineStatus = document.querySelector('#annotation-inline-status')
  const panels = [
    ['bookmark', document.querySelector('#bookmarks')],
    ['highlight', document.querySelector('#highlights')],
  ]
  const retry = document.querySelector('#annotation-retry')
  const color = '#edb84d'

  function setup({ endpoint, token, format, engine, signal, position, jump, canJump, onExpired }) {
    let items = []
    let selection
    let busy = false
    let loaded = false
    let loadError = ''
    let clearStatus

    async function request(suffix, method = 'GET', body) {
      const response = await fetch(endpoint + suffix, {
        method,
        headers: {
          Authorization: 'Bearer ' + token,
          Accept: 'application/json',
          ...(body && { 'Content-Type': 'application/json' }),
        },
        body: body ? JSON.stringify(body) : undefined,
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
      })
      if (response.status === 401) onExpired()
      if (!response.ok) {
        const result = await response.json().catch(() => null)
        const error = new Error(response.status < 500 && result?.message
          ? result.message : 'Não foi possível acessar as marcações. Tente novamente.')
        error.code = result?.code
        throw error
      }
      return response.status === 204 ? undefined : response.json()
    }

    function anchor(value) {
      if (format === 'epub') return value
      const parsed = OrelhaReader.pdfAnchor(value)
      return parsed ? 'page:' + parsed.page : null
    }

    function activeBookmark() {
      const current = anchor(position()?.position)
      return current && items.find((item) => item.type === 'bookmark' &&
        (anchor(item.startPosition) === current || engine.containsPosition?.(item.startPosition)))
    }

    function updateControls() {
      const marked = Boolean(activeBookmark())
      open.disabled = false
      bookmark.disabled = !loaded || busy || !position() || !canJump()
      bookmark.setAttribute('aria-pressed', String(marked))
      bookmark.textContent = marked ? 'Remover marcador desta página' : 'Marcar esta página'
      highlight.hidden = !selection
      highlight.disabled = !loaded || busy || !selection
      retry.hidden = !loadError
      for (const [, list] of panels) {
        for (const button of list.querySelectorAll('button')) {
          button.disabled = busy || (button.classList.contains('annotation-target') && !canJump())
        }
      }
    }

    function renderItems() {
      const date = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
      for (const [type, list] of panels) {
        const rows = items.filter((item) => item.type === type)
        list.replaceChildren()
        if (!rows.length) {
          const empty = document.createElement('li')
          empty.textContent = loaded ? (type === 'bookmark' ? 'Nenhuma página marcada.' : 'Nenhum trecho destacado.') : '—'
          empty.className = 'annotation-empty'
          list.append(empty)
        }
        for (const item of rows) {
          const row = document.createElement('li')
          row.className = 'annotation-row'
          const go = document.createElement('button')
          go.type = 'button'
          go.className = 'annotation-target'
          const page = OrelhaReader.pdfAnchor(item.startPosition)?.page
          const description = document.createElement('span')
          description.textContent = page ? 'Página ' + page
            : new Date(item.createdAt).getTime() ? date.format(new Date(item.createdAt)) : 'Trecho do EPUB'
          go.append(description)
          if (type === 'highlight') {
            const quote = document.createElement('span')
            quote.className = 'annotation-quote'
            quote.textContent = item.highlightedText || 'Trecho destacado'
            go.append(quote)
          }
          go.addEventListener('click', () => {
            if (jump(item)) dialog.close()
          })

          const remove = document.createElement('button')
          remove.type = 'button'
          remove.textContent = 'Remover'
          remove.setAttribute('aria-label', type === 'bookmark' ? 'Remover marcador' : 'Remover destaque')
          remove.addEventListener('click', () => void mutate(async () => {
            try {
              await request('/' + item.id, 'DELETE')
            } catch (error) {
              if (error.code !== 'ANNOTATION_NOT_FOUND') throw error
            }
            items = items.filter(({ id }) => id !== item.id)
          }, type === 'bookmark' ? 'Marcador removido.' : 'Destaque removido.'))
          row.append(go, remove)
          list.append(row)
        }
      }
      updateControls()
      void Promise.resolve(engine.setHighlights(items.filter((item) => item.type === 'highlight')))
        .catch(() => {
          if (!signal.aborted) inlineStatus.textContent = 'Alguns trechos não puderam ser realçados.'
        })
    }

    async function fetchItems() {
      const next = new Map()
      for (let page = 1; ; page++) {
        const result = await request('?perPage=100&page=' + page)
        for (const item of result.data) next.set(item.id, item)
        if (page >= result.metadata.lastPage) return [...next.values()]
      }
    }

    function announce(message) {
      notice.textContent = message
      clearTimeout(clearStatus)
      inlineStatus.textContent = dialog.open ? '' : message
      if (message && !busy) clearStatus = setTimeout(() => { inlineStatus.textContent = '' }, 3500)
    }

    async function load() {
      if (busy) return
      busy = true
      loadError = ''
      announce('Buscando marcações…')
      updateControls()
      try {
        items = await fetchItems()
        loaded = true
        announce('')
      } catch (error) {
        if (signal.aborted) return
        loadError = error.message
        announce(loadError)
      } finally {
        busy = false
        renderItems()
      }
    }

    async function mutate(action, message) {
      if (busy || !loaded) return
      busy = true
      announce('Salvando…')
      updateControls()
      try {
        await action()
        announce(message)
        clearStatus = setTimeout(() => { inlineStatus.textContent = '' }, 3500)
      } catch (error) {
        if (signal.aborted) return
        try {
          // A resposta pode ter se perdido depois de o servidor aplicar a alteração.
          items = await fetchItems()
        } catch {
          loaded = false
          loadError = error.message
        }
        announce(error.message)
      } finally {
        busy = false
        renderItems()
      }
    }

    bookmark.addEventListener('click', () => {
      const startPosition = anchor(position()?.position)
      if (!startPosition) return
      const existing = activeBookmark()
      if (existing) {
        void mutate(async () => {
          await request('/' + existing.id, 'DELETE')
          items = items.filter(({ id }) => id !== existing.id)
        }, 'Marcador removido.')
      } else {
        void mutate(async () => {
          const { data } = await request('', 'POST', { type: 'bookmark', startPosition, color })
          items.unshift(data)
        }, 'Página marcada.')
      }
    })

    // Keeps the selected range alive when tapping the toolbar.
    highlight.addEventListener('pointerdown', (event) => event.preventDefault())
    highlight.addEventListener('click', () => {
      const excerpt = selection
      if (!excerpt) return
      const duplicate = items.some((item) => item.type === 'highlight' &&
        item.startPosition === excerpt.startPosition && item.endPosition === excerpt.endPosition)
      if (duplicate) {
        engine.clearSelection()
        announce('Este trecho já está destacado.')
        return
      }
      void mutate(async () => {
        const { data } = await request('', 'POST', { ...excerpt, type: 'highlight', color })
        items.unshift(data)
        engine.clearSelection()
      }, 'Trecho destacado.')
    })

    open.addEventListener('click', () => {
      clearTimeout(clearStatus)
      inlineStatus.textContent = ''
      dialog.showModal()
      if (!loaded && !busy && !loadError) void load()
    })
    close.addEventListener('click', () => dialog.close())
    retry.addEventListener('click', () => void load())
    updateControls()
    void load()

    return {
      selected(value) {
        selection = value
        updateControls()
      },
      updateControls,
    }
  }

  return { setup }
})()
