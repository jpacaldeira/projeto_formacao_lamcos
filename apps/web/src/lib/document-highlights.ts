export type DocumentExcerpt = {
  startPosition: string
  endPosition: string
  highlightedText: string
}

export type DocumentHighlight = {
  id: number
  startPosition: string
  endPosition: string | null
  color: string
}

export function pdfPosition(value: string) {
  const match = /^page:(\d+)(?::text:(\d+))?$/.exec(value)
  if (!match) return null
  const page = Number(match[1])
  const offset = match[2] === undefined ? null : Number(match[2])
  return Number.isSafeInteger(page) && page > 0 && (offset === null || Number.isSafeInteger(offset))
    ? { page, offset }
    : null
}

export function pdfExcerpt(layer: HTMLElement, page: number, selection: Selection | null): DocumentExcerpt | null {
  if (!selection || selection.isCollapsed || !selection.rangeCount) return null
  const range = selection.getRangeAt(0)
  if (!layer.contains(range.startContainer) || !layer.contains(range.endContainer)) return null
  const raw = range.toString()
  const text = raw.trim().slice(0, 10000)
  if (!text) return null

  const prefix = document.createRange()
  prefix.selectNodeContents(layer)
  prefix.setEnd(range.startContainer, range.startOffset)
  const start = prefix.toString().length + raw.length - raw.trimStart().length
  return {
    startPosition: `page:${page}:text:${start}`,
    endPosition: `page:${page}:text:${start + text.length}`,
    highlightedText: text,
  }
}

export function pdfHighlightRange(layer: HTMLElement, page: number, highlight: DocumentHighlight) {
  const start = pdfPosition(highlight.startPosition)
  const end = highlight.endPosition && pdfPosition(highlight.endPosition)
  if (start?.page !== page || !end || end.page !== page) return null

  const range = document.createRange()
  if (start.offset === null && end.offset === null) {
    range.selectNodeContents(layer)
    return range
  }
  if (start.offset === null || end.offset === null || start.offset >= end.offset) return null

  const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT)
  let startNode: Node | null = null
  let offset = 0
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const length = node.textContent?.length ?? 0
    if (!startNode && start.offset < offset + length) {
      startNode = node
      range.setStart(node, start.offset - offset)
    }
    if (startNode && end.offset <= offset + length) {
      range.setEnd(node, end.offset - offset)
      return range
    }
    offset += length
  }
  return null
}

export async function epubHighlightRange(book: import('epubjs').Book, start: string, end: string) {
  if (!start.startsWith('epubcfi(') || !end.startsWith('epubcfi(')) return null
  const section = book.spine.get(start)
  if (!section || section !== book.spine.get(end)) return null
  const range = await book.getRange(start)
  if (start !== end) {
    const last = await book.getRange(end)
    if (range.startContainer.ownerDocument !== last.endContainer.ownerDocument) return null
    range.setEnd(last.endContainer, last.endOffset)
  }
  if (range.collapsed) return null
  // Keep the selected range CFI, and convert legacy pairs of point CFIs.
  return start === end ? start : section.cfiFromRange(range)
}
