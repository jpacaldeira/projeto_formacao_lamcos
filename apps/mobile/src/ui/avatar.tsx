import { useState } from 'react'
import { Image } from 'expo-image'
import { StyleSheet, Text, View } from 'react-native'
import { apiBase } from '../lib/api'
import { colors } from './theme'

export function Avatar({ name, path, token, size = 42, version }: {
  name: string
  path?: string | null
  token?: string
  size?: number
  version?: string
}) {
  const [failed, setFailed] = useState<string>()
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()
  const allowed = token ? /^\/api\/v1\/users\/\d+\/avatar$/ : /^\/api\/v1\/readers\/\d+\/avatar$/
  const uri = path && allowed.test(path) ? apiBase() + path + (version ? '?v=' + encodeURIComponent(version) : '') : undefined
  return (
    <View style={[styles.portrait, { width: size, height: size, borderRadius: size / 2 }]}
      accessible={false} importantForAccessibility="no-hide-descendants">
      {uri && failed !== uri ? (
        <Image style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="none"
          source={{ uri, ...(token && { headers: { Authorization: 'Bearer ' + token } }) }} onError={() => setFailed(uri)} />
      ) : <Text style={[styles.initials, { fontSize: Math.round(size * 0.32) }]}>{initials || '–'}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  portrait: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#494156', flexShrink: 0 },
  initials: { color: colors.cream, fontWeight: '600' },
})
