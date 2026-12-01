import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { CartProvider } from '../lib/cart'
import { SessionProvider } from '../lib/session'
import { MotionPreferences, useReducedMotion } from '../ui/motion'
import { colors } from '../ui/theme'

function Navigation() {
  const reduced = useReducedMotion()
  return <Stack screenOptions={{
    headerShown: false,
    animation: reduced ? 'none' : 'fade_from_bottom',
    contentStyle: { backgroundColor: colors.background },
  }} />
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <CartProvider>
        <StatusBar style="light" />
        <MotionPreferences><Navigation /></MotionPreferences>
      </CartProvider>
    </SessionProvider>
  )
}
