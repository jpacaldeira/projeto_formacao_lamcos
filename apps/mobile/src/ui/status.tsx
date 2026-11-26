import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, serif } from './theme'

export function Status({ title, message, retry, loading }: {
  title: string
  message?: string
  retry?: () => void
  loading?: boolean
}) {
  return (
    <View style={styles.container}>
      {loading && <ActivityIndicator color={colors.cream} accessibilityLabel={title} />}
      <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>{title}</Text>
      {message && <Text style={styles.message}>{message}</Text>}
      {retry && (
        <Pressable accessibilityRole="button" onPress={retry} style={({ pressed }) => [styles.retry, pressed && styles.pressed]}>
          <Text style={styles.retryText}>Tentar novamente</Text>
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: 56, paddingHorizontal: 20, gap: 12 },
  title: { textAlign: 'center', fontFamily: serif, fontSize: 24, color: colors.cream },
  message: { textAlign: 'center', fontSize: 15, lineHeight: 22, maxWidth: 360, color: colors.muted },
  retry: { minHeight: 48, borderRadius: 12, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: colors.cream, marginTop: 4 },
  retryText: { fontSize: 15, color: colors.ink, fontWeight: '600' },
  pressed: { opacity: 0.82 },
})
