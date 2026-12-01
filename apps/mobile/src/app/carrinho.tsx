import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useFocusEffect, useRouter } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getOwnedBooks } from '../lib/account'
import { ApiError } from '../lib/api'
import { useCart } from '../lib/cart'
import { bookAuthors, bookPrice, formatMoney, getBook, type Book } from '../lib/catalog'
import { canBuy, openOrder, type PaymentMethod } from '../lib/commerce'
import { useSession } from '../lib/session'
import { BookCover } from '../ui/book-cover'
import { checkoutStyles as shared } from '../ui/checkout'
import { Status } from '../ui/status'
import { colors, layout } from '../ui/theme'
import { MotionPressable } from '../ui/motion'

type Line = { id: number; book: Book | null; owned: boolean }

export default function CartScreen() {
  const router = useRouter()
  const { session, restoring, restoreError, expireSession, retryRestore } = useSession()
  const { bookIds, orders, ready, readError, retryRead, remove, rememberOrder, storageError } = useCart()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ ids: number[]; token?: string; attempt: number; lines: Line[] }>()
  const [loadError, setLoadError] = useState<{ ids: number[]; token?: string; attempt: number; message: string }>()
  const [submitError, setSubmitError] = useState<string>()
  const [payment, setPayment] = useState<PaymentMethod>('pix')
  const [installments, setInstallments] = useState(1)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const visible = useRef(false)
  const token = session?.token
  const orderId = session ? orders[session.user.id] : undefined

  useFocusEffect(useCallback(() => {
    visible.current = true
    setAttempt((value) => value + 1)
    return () => { visible.current = false }
  }, []))

  useEffect(() => {
    if (!ready || !bookIds.length) return
    const controller = new AbortController()
    const check = token ? getOwnedBooks(token, bookIds, controller.signal) : Promise.resolve(null)
    check.then((owned) => Promise.all(bookIds.map(async (id): Promise<Line> => {
      const entry = owned?.get(id)
      if (entry) return { id, book: entry.book, owned: true }
      try {
        const book = await getBook(id, controller.signal)
        return { id, book: book.hasEbook ? book : null, owned: false }
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return { id, book: null, owned: false }
        throw error
      }
    }))).then((lines) => {
      if (!controller.signal.aborted) {
        setLoadError(undefined)
        setResult({ ids: bookIds, token, attempt, lines })
      }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        if (token && error instanceof ApiError && error.status === 401) {
          void expireSession(token).catch(() => undefined)
          return
        }
        setLoadError({ ids: bookIds, token, attempt, message: error instanceof Error ? error.message : 'Tente novamente.' })
      }
    })
    return () => controller.abort()
  }, [attempt, bookIds, expireSession, ready, token])

  const lines = result?.ids === bookIds && result.token === token && result.attempt === attempt ? result.lines : undefined
  const failure = loadError?.ids === bookIds && loadError.token === token && loadError.attempt === attempt ? loadError.message : undefined
  const available = lines?.flatMap(({ owned, book }) => !owned && book ? [book] : []) ?? []
  const unavailable = lines?.some(({ owned, book }) => !owned && !book)
  const subtotal = available.reduce((cents, book) => cents + Math.round(book.price * 100), 0)
  const total = available.reduce((cents, book) => cents + Math.round((book.promoPrice ?? book.price) * 100), 0)
  const installmentsLabel = installments === 1 ? 'À vista' : installments + '× de aprox. ' + formatMoney(total / installments / 100)
  const buyer = session && canBuy(session.user)

  async function continueCheckout() {
    if (!session || !buyer || !available.length || unavailable || pending.current || orderId) return
    pending.current = true
    setBusy(true)
    setSubmitError(undefined)
    try {
      const order = await openOrder(session, available.map(({ id }) => id), payment, installments)
      rememberOrder(session.user.id, order.id)
      if (visible.current) router.push({ pathname: '/pedidos/[id]', params: { id: String(order.id) } })
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        void expireSession(session.token).catch(() => undefined)
      } else if (visible.current) {
        setSubmitError(error instanceof Error ? error.message : 'Não foi possível gerar o pedido.')
        setAttempt((value) => value + 1)
      }
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return (
    <SafeAreaView style={layout.screen}>
      <ScrollView contentContainerStyle={[layout.frame, shared.content]}>
        <Link href="/" dismissTo asChild>
          <MotionPressable accessibilityRole="link" style={shared.back}><Text style={shared.linkText}>‹  Catálogo</Text></MotionPressable>
        </Link>
        <Text accessibilityRole="header" style={shared.title}>Seu carrinho</Text>
        {bookIds.length > 0 && <Text style={shared.muted}>{bookIds.length} {bookIds.length === 1 ? 'edição digital' : 'edições digitais'}</Text>}
        {storageError && <Text accessibilityRole="alert" style={shared.error}>O carrinho fica disponível nesta sessão, mas não foi possível salvá-lo no aparelho.</Text>}
        {orderId && (
          <Link href={{ pathname: '/pedidos/[id]', params: { id: String(orderId) } }} asChild>
            <MotionPressable accessibilityRole="link" style={shared.primary}>
              <Text style={shared.primaryText}>Retomar pedido</Text>
            </MotionPressable>
          </Link>
        )}
        {readError ? <Status title="Não foi possível recuperar seu carrinho" retry={retryRead} />
          : !ready ? <Status title="Carregando carrinho" loading />
          : !bookIds.length ? (
            <View style={[shared.surface, styles.empty]}>
              <Text accessibilityRole="header" style={shared.sectionTitle}>Seu carrinho está vazio</Text>
              <Link href="/" dismissTo asChild>
                <MotionPressable accessibilityRole="link" style={shared.primary}>
                  <Text style={shared.primaryText}>Explorar catálogo</Text>
                </MotionPressable>
              </Link>
            </View>
          ) : failure ? (
            <Status title="Não foi possível carregar o carrinho" message={failure} retry={() => {
              setLoadError(undefined)
              setResult(undefined)
              setAttempt((value) => value + 1)
            }} />
          ) : !lines ? <Status title="Conferindo os livros" loading /> : (
            <>
              <View style={shared.section}>
                {lines.map(({ id, book, owned }) => (
                  <View key={id} style={styles.item}>
                    {book && <BookCover book={book} style={styles.cover} compact />}
                    <View style={styles.itemCopy}>
                      <Text style={shared.sectionTitle}>{book?.title ?? 'Livro indisponível'}</Text>
                      {book && <Text style={shared.muted}>{bookAuthors(book)}</Text>}
                      {owned ? (
                        <Link href={{ pathname: '/meus-livros/[id]', params: { id: String(id) } }} asChild>
                          <MotionPressable accessibilityRole="link" style={shared.back}><Text style={shared.linkText}>Ver na biblioteca</Text></MotionPressable>
                        </Link>
                      ) : book && <Text style={styles.lineAmount}>{bookPrice(book)}</Text>}
                      <Pressable accessibilityRole="button" accessibilityLabel={book ? 'Remover ' + book.title : 'Remover livro indisponível'}
                        disabled={busy} onPress={() => { setSubmitError(undefined); remove(id) }} style={styles.remove}>
                        <Text style={shared.linkText}>Remover</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>

              {!orderId && (
                <View style={[shared.surface, styles.receipt]}>
                  <Text accessibilityRole="header" style={shared.sectionTitle}>Resumo do pedido</Text>
                  <View style={shared.total}><Text style={shared.muted}>Subtotal</Text><Text style={shared.muted}>{formatMoney(subtotal / 100)}</Text></View>
                  {subtotal > total && <View style={shared.total}><Text style={shared.muted}>Desconto</Text><Text style={shared.muted}>−{formatMoney((subtotal - total) / 100)}</Text></View>}
                  <View style={[shared.total, styles.receiptTotal]}>
                    <Text style={shared.sectionTitle}>Total estimado</Text>
                    <Text style={shared.totalValue}>{formatMoney(total / 100)}</Text>
                  </View>
                  <Text style={shared.muted}>Pagamento simulado, sem cobrança.</Text>
                  {unavailable ? <Text accessibilityRole="alert" style={shared.error}>Remova os livros indisponíveis para continuar.</Text>
                    : restoring ? <Text style={shared.muted}>Recuperando sua conta…</Text>
                      : restoreError ? <Status title="Não foi possível recuperar sua conta" retry={retryRestore} />
                      : !available.length ? <Text style={shared.muted}>Os livros da sua biblioteca ficam fora da compra.</Text>
                      : !session ? (
                        <Link href={{ pathname: '/entrar', params: { next: 'carrinho' } }} replace asChild>
                          <MotionPressable accessibilityRole="link" style={shared.primary}>
                            <Text style={shared.primaryText}>Entrar para continuar</Text>
                          </MotionPressable>
                        </Link>
                      ) : !buyer ? <Text style={shared.error}>Sua conta não pode fazer compras.</Text> : (
                        <>
                          <Text style={shared.sectionTitle}>Forma de pagamento</Text>
                          <View style={styles.options}>
                            {(['pix', 'card'] as const).map((method) => (
                              <MotionPressable key={method} accessibilityRole="radio" accessibilityState={{ checked: payment === method, disabled: busy }}
                                disabled={busy} onPress={() => { setPayment(method); setSubmitError(undefined) }}
                                style={[shared.secondary, styles.option, payment === method && styles.selected]}>
                                <Text style={shared.linkText}>{method === 'pix' ? 'Pix' : 'Cartão'}</Text>
                              </MotionPressable>
                            ))}
                          </View>
                          {payment === 'card' && (
                            <View style={shared.section}>
                              <Text style={shared.muted}>{installmentsLabel} · sem juros</Text>
                              <View style={styles.options}>
                                {[1, 2, 3].map((count) => (
                                  <MotionPressable key={count} accessibilityRole="radio" accessibilityLabel={count + ' parcelas'}
                                    accessibilityState={{ checked: installments === count, disabled: busy }}
                                    disabled={busy} onPress={() => { setInstallments(count); setSubmitError(undefined) }}
                                    style={[shared.secondary, styles.option, installments === count && styles.selected]}>
                                    <Text style={shared.linkText}>{count}×</Text>
                                  </MotionPressable>
                                ))}
                              </View>
                            </View>
                          )}
                          {submitError && <Text accessibilityRole="alert" style={shared.error}>{submitError}</Text>}
                          <MotionPressable accessibilityRole="button" accessibilityState={{ busy, disabled: busy }}
                            disabled={busy} onPress={() => void continueCheckout()}
                            style={[shared.primary, busy && shared.disabled]}>
                            <Text style={shared.primaryText}>{busy ? 'Preparando…' : 'Revisar pedido'}</Text>
                          </MotionPressable>
                        </>
                      )}
                </View>
              )}
              <Link href="/" dismissTo asChild>
                <MotionPressable accessibilityRole="link" style={shared.secondary}>
                  <Text style={shared.linkText}>Continuar explorando</Text>
                </MotionPressable>
              </Link>
            </>
          )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  empty: { gap: 16, padding: 20 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 14, backgroundColor: colors.surface },
  lineAmount: { color: colors.cream, fontSize: 16, fontWeight: '600' },
  receipt: { borderRadius: 16, padding: 18, borderTopColor: '#ded0aa', borderTopWidth: 3 },
  receiptTotal: { borderTopColor: colors.line, borderTopWidth: 1, paddingTop: 12 },
  cover: { width: 62, flexShrink: 0 },
  itemCopy: { flex: 1, minWidth: 0, gap: 5 },
  remove: { minHeight: 48, alignSelf: 'flex-start', justifyContent: 'center', paddingEnd: 12 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { flexGrow: 1, minWidth: 65 },
  selected: { backgroundColor: colors.recess, borderColor: colors.cream },
})
