import { useEffect, useRef } from 'react'
import { parseReaderEvent, type ReaderSurfaceProps } from '../lib/reader'
import { Status } from './status'

export function ReaderSurface({ uri, launch, command, onEvent }: ReaderSurfaceProps) {
  const frame = useRef<HTMLIFrameElement>(null)
  const origin = typeof window !== 'undefined' ? new URL(uri, window.location.href).origin : undefined
  const sameOrigin = typeof window !== 'undefined' && origin === window.location.origin

  useEffect(() => {
    if (!sameOrigin) return
    function receive(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || event.origin !== origin || typeof event.data !== 'string') return
      const parsed = parseReaderEvent(event.data)
      if (parsed) onEvent(parsed)
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [onEvent, origin, sameOrigin])

  useEffect(() => {
    if (command && sameOrigin && origin) frame.current?.contentWindow?.postMessage(JSON.stringify(command), origin)
  }, [command, sameOrigin, origin])

  if (!sameOrigin || !origin) {
    return <Status title="Abra no Expo Go" message="Na prévia web, o leitor funciona com a API local encaminhada pelo Metro." />
  }

  return (
    <iframe
      ref={frame}
      src={uri}
      title="Leitor de e-books da Orelha"
      sandbox="allow-scripts allow-same-origin"
      style={{ flex: 1, width: '100%', border: 0, minHeight: 0 }}
      onLoad={() => frame.current?.contentWindow?.postMessage(JSON.stringify(launch), origin)}
      onError={() => onEvent({ kind: 'error', message: 'Não foi possível iniciar o leitor.' })}
    />
  )
}
