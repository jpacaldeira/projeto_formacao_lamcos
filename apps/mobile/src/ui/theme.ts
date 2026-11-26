import { Platform, StyleSheet } from 'react-native'

export const colors = {
  background: '#1b1b28',
  surface: '#272635',
  recess: '#171722',
  line: '#494557',
  cream: '#fff5d6',
  text: '#eeeaf2',
  muted: '#bcb7ca',
  error: '#ffb9b0',
  ink: '#322e3e',
}

export const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' })

export const layout = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  frame: { width: '100%', maxWidth: 1080, alignSelf: 'center', paddingHorizontal: 20 },
})
