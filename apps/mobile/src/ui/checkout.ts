import { StyleSheet } from 'react-native'
import { colors, serif } from './theme'

export const checkoutStyles = StyleSheet.create({
  content: { maxWidth: 680, paddingBottom: 34, gap: 20 },
  back: { minHeight: 48, alignSelf: 'flex-start', justifyContent: 'center', paddingEnd: 12 },
  linkText: { color: colors.cream, fontSize: 15, fontWeight: '600' },
  title: { color: colors.cream, fontFamily: serif, fontSize: 35, letterSpacing: -0.6 },
  section: { gap: 12 },
  sectionTitle: { color: colors.cream, fontSize: 18, fontWeight: '600' },
  surface: { backgroundColor: colors.surface, padding: 16, borderRadius: 14, gap: 12 },
  muted: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  error: { color: colors.error, fontSize: 15, lineHeight: 21 },
  total: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  totalValue: { color: colors.cream, fontSize: 24, fontWeight: '700' },
  primary: {
    minHeight: 52, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: colors.cream, borderRadius: 12,
  },
  primaryText: { color: colors.ink, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  secondary: {
    minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8,
    borderWidth: 1, borderColor: colors.line, borderRadius: 12,
  },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.55 },
})
