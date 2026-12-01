import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Redirect, useFocusEffect } from 'expo-router'
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { Session } from '../../lib/account'
import { ApiError } from '../../lib/api'
import { formatMoney } from '../../lib/catalog'
import { canBuy, getOrderHistory, orderStatusLabel, type Order } from '../../lib/commerce'
import { useSession } from '../../lib/session'
import { checkoutStyles as shared } from '../../ui/checkout'
import { MotionPressable } from '../../ui/motion'
import { Status } from '../../ui/status'
import { colors, layout } from '../../ui/theme'

type Request = { page: number }
type Result = { request: Request; orders: Order[]; lastPage: number }
const orderDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' })

function OrderHistory({ session }: { session: Session }) {
  const { expireSession } = useSession()
  const [request, setRequest] = useState<Request>({ page: 1 })
  const [result, setResult] = useState<Result>()
  const [failure, setFailure] = useState<{ request: Request; message: string }>()
  const visited = useRef(false)

  useFocusEffect(useCallback(() => {
    if (visited.current) setRequest({ page: 1 })
    visited.current = true
  }, []))

  useEffect(() => {
    const controller = new AbortController()
    getOrderHistory(session, request.page, controller.signal).then(({ data, metadata }) => {
      if (controller.signal.aborted) return
      setResult((previous) => {
        const earlier = request.page > 1 ? previous?.orders ?? [] : []
        const orders = new Map([...earlier, ...data].map((order) => [order.id, order]))
        return { request, orders: [...orders.values()], lastPage: metadata.lastPage }
      })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && error.status === 401) {
        void expireSession(session.token).catch(() => undefined)
        return
      }
      setFailure({ request, message: error instanceof Error ? error.message : 'Confira a conexão e tente novamente.' })
    })
    return () => controller.abort()
  }, [expireSession, request, session])

  const orders = result?.orders ?? []
  const error = failure?.request === request ? failure.message : undefined
  const loading = result?.request !== request && !error
  const retry = () => setRequest({ ...request })
  const failureState = error ? <Status title="Não foi possível consultar os pedidos" message={error} retry={retry} /> : undefined

  return (
    <FlatList
      data={orders}
      keyExtractor={(order) => String(order.id)}
      onRefresh={() => setRequest({ page: 1 })}
      refreshing={Boolean(result && loading && request.page === 1)}
      contentContainerStyle={[layout.frame, shared.content]}
      ListHeaderComponent={<OrderHeader />}
      renderItem={({ item }) => (
        <Link href={{ pathname: '/pedidos/[id]', params: { id: String(item.id), origem: 'historico' } }} asChild>
          <MotionPressable accessibilityRole="link" style={styles.order}>
            <View style={styles.row}>
              <Text style={shared.linkText}>{orderStatusLabel[item.status]}</Text>
              <Text style={styles.date}>{orderDate.format(new Date(item.createdAt))}</Text>
            </View>
            <View style={styles.items}>
              {item.items.map((entry) => (
                <View key={entry.id} style={styles.item}>
                  <Text style={styles.bookTitle}>{entry.bookTitle ?? 'Livro #' + entry.bookId}</Text>
                  <Text style={styles.itemAmount}>{formatMoney(entry.unitPrice)}</Text>
                </View>
              ))}
            </View>
            <View style={styles.row}>
              <Text style={shared.muted}>{item.paymentMethod === 'pix' ? 'Pix' : 'Cartão'} · Total</Text>
              <Text style={styles.amount}>{formatMoney(item.totalAmount)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.number}>{item.orderNumber}</Text>
              <Text style={shared.linkText}>{item.status === 'pending' ? 'Retomar pedido ›' : 'Ver detalhes ›'}</Text>
            </View>
          </MotionPressable>
        </Link>
      )}
      ListEmptyComponent={error ? failureState
        : loading ? <Status title="Buscando seus pedidos" loading />
          : (
            <View style={styles.empty}>
              <Status title="Você ainda não tem pedidos" />
              <Link href="/" dismissTo asChild>
                <Pressable accessibilityRole="link" style={shared.secondary}><Text style={shared.linkText}>Explorar catálogo</Text></Pressable>
              </Link>
            </View>
          )}
      ListFooterComponent={orders.length ? error ? failureState
        : loading && request.page > 1 ? <Status title="Carregando mais pedidos" loading />
          : result && request.page < result.lastPage ? (
            <Pressable accessibilityRole="button" disabled={loading} onPress={() => setRequest({ page: request.page + 1 })}
              style={[shared.secondary, loading && shared.disabled]}>
              <Text style={shared.linkText}>Carregar mais pedidos</Text>
            </Pressable>
          ) : undefined : undefined}
    />
  )
}

function OrderHeader() {
  return (
    <View style={shared.section}>
      <Link href="/conta" dismissTo asChild>
        <Pressable accessibilityRole="link" style={shared.back}><Text style={shared.linkText}>‹  Minha conta</Text></Pressable>
      </Link>
      <Text accessibilityRole="header" style={shared.title}>Meus pedidos</Text>
    </View>
  )
}

export default function OrdersScreen() {
  const { session, restoring, restoreError, retryRestore } = useSession()
  if (!session && !restoring && !restoreError) {
    return <Redirect href={{ pathname: '/entrar', params: { next: 'pedidos' } }} />
  }
  return (
    <SafeAreaView style={layout.screen}>
      {session && canBuy(session.user) ? <OrderHistory key={session.user.id} session={session} /> : (
        <View style={layout.frame}>
          <OrderHeader />
          {restoring ? <Status title="Recuperando sua sessão" loading />
            : restoreError ? <Status title="Sessão indisponível" message={restoreError} retry={retryRestore} />
              : <Status title="Pedidos indisponíveis para esta conta" />}
        </View>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  order: { backgroundColor: colors.surface, borderRadius: 14, padding: 16, gap: 12 },
  items: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: 10, gap: 9 },
  item: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  date: { color: colors.muted, fontSize: 13 },
  bookTitle: { flex: 1, minWidth: 0, color: colors.cream, fontSize: 16, lineHeight: 22, fontWeight: '600' },
  itemAmount: { color: colors.muted, fontSize: 13, fontVariant: ['tabular-nums'] },
  number: { color: colors.muted, fontSize: 12, flexShrink: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 16, rowGap: 4 },
  amount: { color: colors.cream, fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] },
  empty: { alignItems: 'center' },
})
