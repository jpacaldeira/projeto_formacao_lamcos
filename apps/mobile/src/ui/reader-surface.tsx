import { useEffect, useRef } from 'react'
import { WebView } from 'react-native-webview'
import { parseReaderEvent, type ReaderSurfaceProps } from '../lib/reader'
import { colors } from './theme'

export function ReaderSurface({ uri, launch, command, onEvent }: ReaderSurfaceProps) {
  const frame = useRef<WebView<object>>(null)
  const origin = new URL(uri).origin

  useEffect(() => {
    if (command) frame.current?.postMessage(JSON.stringify(command))
  }, [command])

  return (
    <WebView<object>
      ref={frame}
      source={{ uri }}
      style={{ flex: 1, backgroundColor: colors.background }}
      originWhitelist={['*']}
      allowFileAccess={false}
      allowFileAccessFromFileURLs={false}
      allowUniversalAccessFromFileURLs={false}
      javaScriptCanOpenWindowsAutomatically={false}
      setSupportMultipleWindows={false}
      sharedCookiesEnabled={false}
      thirdPartyCookiesEnabled={false}
      domStorageEnabled={false}
      mixedContentMode="never"
      onShouldStartLoadWithRequest={({ url, isTopFrame }) =>
        url === uri || (isTopFrame !== true && (url === 'about:blank' || url === 'about:srcdoc' || url.startsWith('blob:' + origin + '/')))}
      onLoad={({ nativeEvent }) => {
        if (nativeEvent.url === uri) frame.current?.postMessage(JSON.stringify(launch))
      }}
      onMessage={({ nativeEvent }) => {
        if (![uri, origin, origin + '/'].includes(nativeEvent.url)) return
        const event = parseReaderEvent(nativeEvent.data)
        if (event) onEvent(event)
      }}
      onError={() => onEvent({ kind: 'error', message: 'Não foi possível iniciar o leitor.' })}
      onHttpError={({ nativeEvent }) => {
        if (nativeEvent.url === uri) onEvent({ kind: 'error', message: 'O painel de leitura está indisponível.' })
      }}
    />
  )
}
