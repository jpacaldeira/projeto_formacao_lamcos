import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { CartProvider } from '../lib/cart'
import { SessionProvider } from '../lib/session'
import { colors } from '../ui/theme'

export default function RootLayout() {
  return (
    <SessionProvider>
      <CartProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
      </CartProvider>
    </SessionProvider>
  )
}
