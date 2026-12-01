import { useEffect, useRef, useState } from 'react'
import { Link, Redirect, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { Session } from '../../lib/account'
import { ApiError } from '../../lib/api'
import { useCart } from '../../lib/cart'
import { formatMoney, getBook } from '../../lib/catalog'
import { canBuy, getOwnOrder, orderStatusLabel, updateOrder, type Order, type Outcome } from '../../lib/commerce'
import { getLibraryBook, libraryBookId } from '../../lib/reader'
import { useSession } from '../../lib/session'
import { checkoutStyles as shared } from '../../ui/checkout'
import { Status } from '../../ui/status'
import { colors, layout } from '../../ui/theme'

function paymentLabel(order: Order) {
  if (order.paymentMethod === 'pix') return 'Pix à vista'
  const amounts = order.payments.map((cents) => formatMoney(cents / 100))
  if (amounts.length <= 1) return 'Cartão à vista'
  return amounts.every((amount) => amount === amounts[0])
    ? 'Cartão · ' + amounts.length + '× de ' + amounts[0] + ' sem juros'
    : 'Cartão · ' + amounts.join(' + ') + ' sem juros'
}

function OrderContent({ id, session, history }: { id: number; session: Session; history: boolean }) {
  const { ready, finishOrder } = useCart()
  const { expireSession } = useSession()
  const [order, setOrder] = useState<Order>()
  const [titles, setTitles] = useState<Record<number, string>>({})
  const [failure, setFailure] = useState<string>()
  const [actionError, setActionError] = useState<string>()
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const pendingAction = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    getOwnOrder(id, session, controller.signal).then((value) => {
      if (controller.signal.aborted) return
      setOrder(value)
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && error.status === 401) {
        void expireSession(session.token).catch(() => undefined)
        return
      }
      if (error instanceof ApiError && error.status === 404) finishOrder(session.user.id, id, [])
      setFailure(error instanceof Error ? error.message : 'Tente consultar o pedido novamente.')
    })
    return () => controller.abort()
  }, [attempt, expireSession, finishOrder, id, session])

  useEffect(() => {
    if (!ready || !order || order.status === 'pending') return
    const purchased = order.status === 'paid' ? order.items.map(({ bookId }) => bookId) : []
    finishOrder(session.user.id, order.id, purchased)
  }, [finishOrder, order, ready, session.user.id])

  useEffect(() => {
    if (!order) return
    const missing = order.items.filter(({ bookTitle }) => !bookTitle)
    if (!missing.length) return
    const controller = new AbortController()
    Promise.all(missing.map(async ({ bookId }) => {
      try {
        if (order.status === 'paid') {
          const entry = await getLibraryBook(bookId, session.token, controller.signal).catch(() => null)
          if (entry) return [bookId, entry.book.title] as const
        }
        return [bookId, (await getBook(bookId, controller.signal)).title] as const
      } catch {
        return [bookId, 'Livro #' + bookId] as const
      }
    })).then((books) => {
      if (!controller.signal.aborted) setTitles(Object.fromEntries(books))
    })
    return () => controller.abort()
  }, [order, session])

  async function choose(action: Outcome | 'cancel') {
    if (pendingAction.current || order?.status !== 'pending') return
    pendingAction.current = true
    setBusy(true)
    setActionError(undefined)
    try {
      const updated = await updateOrder(id, session, action)
      if (updated.status !== 'pending') {
        finishOrder(session.user.id, updated.id, updated.status === 'paid' ? updated.items.map(({ bookId }) => bookId) : [])
      }
      setOrder(updated)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        void expireSession(session.token).catch(() => undefined)
      } else {
        const updated = await getOwnOrder(id, session).catch(() => undefined)
        if (updated && updated.status !== 'pending') {
          finishOrder(session.user.id, id, updated.status === 'paid' ? updated.items.map(({ bookId }) => bookId) : [])
          setOrder(updated)
        } else {
          setActionError(error instanceof Error ? error.message : 'Não foi possível concluir a operação.')
        }
      }
    } finally {
      pendingAction.current = false
      setBusy(false)
    }
  }

  if (failure) return <Status title="Pedido indisponível" message={failure} retry={() => {
    setFailure(undefined)
    setAttempt((value) => value + 1)
  }} />
  if (!order) return <Status title="Carregando pedido" loading />

  return (
    <>
      <View style={shared.section}>
        <Text accessibilityRole="header" style={shared.title}>{orderStatusLabel[order.status]}</Text>
        <Text style={shared.muted}>{order.orderNumber}</Text>
      </View>
      <View style={shared.surface}>
        <Text accessibilityRole="header" style={shared.sectionTitle}>Resumo do pedido</Text>
        {order.items.map((item) => (
          <View key={item.id} style={styles.item}>
            <Text style={styles.itemTitle}>{item.bookTitle ?? titles[item.bookId] ?? 'Livro #' + item.bookId}</Text>
            <Text style={shared.muted}>{formatMoney(item.unitPrice)}</Text>
          </View>
        ))}
        <View style={[shared.total, styles.total]}>
          <Text style={shared.sectionTitle}>Total</Text>
          <Text style={shared.totalValue}>{formatMoney(order.totalAmount)}</Text>
        </View>
        <Text style={shared.muted}>{paymentLabel(order)}</Text>
      </View>
      {order.status === 'pending' ? (
        <View style={shared.section}>
          <Text style={shared.muted}>Pagamento simulado, sem cobrança.</Text>
          {actionError && <Text accessibilityRole="alert" style={shared.error}>{actionError}</Text>}
          <Pressable accessibilityRole="button" accessibilityState={{ busy, disabled: busy }} disabled={busy}
            onPress={() => void choose('approved')}
            style={[shared.primary, busy && shared.disabled]}>
            <Text style={shared.primaryText}>{busy ? 'Processando…' : 'Simular pagamento aprovado'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void choose('refused')} style={[shared.secondary, busy && shared.disabled]}>
            <Text style={shared.linkText}>Simular recusa</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void choose('cancel')} style={[shared.secondary, busy && shared.disabled]}>
            <Text style={shared.linkText}>Cancelar pedido</Text>
          </Pressable>
        </View>
      ) : order.status === 'paid' ? (
        <Link href="/biblioteca" dismissTo asChild>
          <Pressable accessibilityRole="link" style={shared.primary}><Text style={shared.primaryText}>Abrir Meus livros</Text></Pressable>
        </Link>
      ) : (
        <Link href={history ? '/pedidos' : '/carrinho'} dismissTo asChild>
          <Pressable accessibilityRole="link" style={shared.primary}>
            <Text style={shared.primaryText}>{history ? 'Voltar aos pedidos' : 'Voltar ao carrinho'}</Text>
          </Pressable>
        </Link>
      )}
    </>
  )
}

export default function OrderScreen() {
  const { id: routeId, origem } = useLocalSearchParams<{ id?: string; origem?: string }>()
  const history = origem === 'historico'
  const id = libraryBookId(routeId)
  const { session, restoring, restoreError, retryRestore } = useSession()
  const { ready, readError, retryRead } = useCart()
  if (id && !session && !restoring && !restoreError) {
    return <Redirect href={{ pathname: '/entrar', params: { next: 'pedido', pedido: String(id), ...(history && { origem: 'historico' }) } }} />
  }

  return (
    <SafeAreaView style={layout.screen}>
      <ScrollView contentContainerStyle={[layout.frame, shared.content]}>
        <Link href={history ? '/pedidos' : '/carrinho'} dismissTo asChild>
          <Pressable accessibilityRole="link" style={shared.back}>
            <Text style={shared.linkText}>{history ? '‹  Meus pedidos' : '‹  Carrinho'}</Text>
          </Pressable>
        </Link>
        {restoring ? <Status title="Recuperando sua sessão" loading />
          : restoreError ? <Status title="Sessão indisponível" message={restoreError} retry={retryRestore} />
            : !history && readError ? <Status title="Não foi possível recuperar seu carrinho" retry={retryRead} />
              : !history && !ready ? <Status title="Carregando carrinho" loading />
                : session && id && canBuy(session.user) ? <OrderContent key={id} id={id} session={session} history={history} />
                  : <Status title="Pedido indisponível" />}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  itemTitle: { flex: 1, color: colors.text, fontSize: 15 },
  total: { borderTopWidth: 1, borderColor: colors.line, paddingTop: 12 },
})
