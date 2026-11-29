import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useFocusEffect, useRouter } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../lib/api'
import { useCart } from '../lib/cart'
import { bookAuthors, bookPrice, formatMoney, getBook, type Book } from '../lib/catalog'
import { canBuy, openOrder, type PaymentMethod } from '../lib/commerce'
import { useSession } from '../lib/session'
import { BookCover } from '../ui/book-cover'
import { checkoutStyles as shared } from '../ui/checkout'
import { Status } from '../ui/status'
import { colors, layout } from '../ui/theme'

type Line = { id: number; book: Book | null }

export default function CartScreen() {
  const router = useRouter()
  const { session, restoring, expireSession } = useSession()
  const { bookIds, orders, ready, readError, retryRead, remove, rememberOrder, storageError } = useCart()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ ids: number[]; lines: Line[] }>()
  const [loadError, setLoadError] = useState<{ ids: number[]; message: string }>()
  const [submitError, setSubmitError] = useState<string>()
  const [payment, setPayment] = useState<PaymentMethod>('pix')
  const [installments, setInstallments] = useState(1)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const visible = useRef(false)
  const orderId = session ? orders[session.user.id] : undefined

  useFocusEffect(useCallback(() => {
    visible.current = true
    return () => { visible.current = false }
  }, []))

  useEffect(() => {
    if (!ready || !bookIds.length) return
    const controller = new AbortController()
    Promise.all(bookIds.map(async (id): Promise<Line> => {
      try {
        const book = await getBook(id, controller.signal)
        return { id, book: book.hasEbook ? book : null }
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return { id, book: null }
        throw error
      }
    })).then((lines) => {
      if (!controller.signal.aborted) setResult({ ids: bookIds, lines })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setLoadError({ ids: bookIds, message: error instanceof Error ? error.message : 'Tente novamente.' })
      }
    })
    return () => controller.abort()
  }, [attempt, bookIds, ready])

  const lines = result?.ids === bookIds ? result.lines : undefined
  const failure = loadError?.ids === bookIds ? loadError.message : undefined
  const unavailable = lines?.some(({ book }) => !book)
  const total = (lines?.reduce((sum, { book }) =>
    sum + (book ? Math.round((book.promoPrice ?? book.price) * 100) : 0), 0) ?? 0) / 100
  const buyer = session && canBuy(session.user)

  async function continueCheckout() {
    if (!session || !buyer || !lines?.length || unavailable || pending.current || orderId) return
    pending.current = true
    setBusy(true)
    setSubmitError(undefined)
    try {
      const order = await openOrder(session, bookIds, payment, installments)
      rememberOrder(session.user.id, order.id)
      if (visible.current) router.push({ pathname: '/pedidos/[id]', params: { id: String(order.id) } })
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        void expireSession(session.token).catch(() => undefined)
      } else if (visible.current) {
        setSubmitError(error instanceof Error ? error.message : 'Não foi possível gerar o pedido.')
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
          <Pressable accessibilityRole="link" style={shared.back}><Text style={shared.linkText}>‹  Catálogo</Text></Pressable>
        </Link>
        <Text accessibilityRole="header" style={shared.title}>Seu carrinho</Text>
        {storageError && <Text accessibilityRole="alert" style={shared.error}>O carrinho fica disponível nesta sessão, mas não foi possível salvá-lo no aparelho.</Text>}
        {orderId && (
          <Link href={{ pathname: '/pedidos/[id]', params: { id: String(orderId) } }} asChild>
            <Pressable accessibilityRole="link" style={shared.primary}>
              <Text style={shared.primaryText}>Retomar pedido</Text>
            </Pressable>
          </Link>
        )}
        {readError ? <Status title="Não foi possível recuperar seu carrinho" retry={retryRead} />
          : !ready ? <Status title="Carregando carrinho" loading />
          : !bookIds.length ? (
            <View style={shared.section}>
              <Status title="Seu carrinho está vazio" />
              <Link href="/" dismissTo asChild>
                <Pressable accessibilityRole="link" style={shared.secondary}>
                  <Text style={shared.linkText}>Explorar catálogo</Text>
                </Pressable>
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
                {lines.map(({ id, book }) => (
                  <View key={id} style={styles.item}>
                    {book && <BookCover book={book} style={styles.cover} compact />}
                    <View style={styles.itemCopy}>
                      <Text style={shared.sectionTitle}>{book?.title ?? 'Livro indisponível'}</Text>
                      {book && <Text style={shared.muted}>{bookAuthors(book)} · {bookPrice(book)}</Text>}
                      <Pressable accessibilityRole="button" accessibilityLabel={book ? 'Remover ' + book.title : 'Remover livro indisponível'}
                        disabled={busy} onPress={() => { setSubmitError(undefined); remove(id) }} style={styles.remove}>
                        <Text style={shared.linkText}>Remover</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>

              {!orderId && (
                <View style={shared.surface}>
                  <View style={shared.total}>
                    <Text style={shared.sectionTitle}>Total estimado</Text>
                    <Text style={shared.totalValue}>{formatMoney(total)}</Text>
                  </View>
                  <Text style={shared.muted}>Pagamento simulado, sem cobrança.</Text>
                  {unavailable ? <Text accessibilityRole="alert" style={shared.error}>Remova os livros indisponíveis para continuar.</Text>
                    : restoring ? <Text style={shared.muted}>Recuperando sua conta…</Text>
                      : !session ? (
                        <Link href={{ pathname: '/entrar', params: { next: 'carrinho' } }} replace asChild>
                          <Pressable accessibilityRole="link" style={shared.primary}>
                            <Text style={shared.primaryText}>Entrar para continuar</Text>
                          </Pressable>
                        </Link>
                      ) : !buyer ? <Text style={shared.error}>Sua conta não pode fazer compras.</Text> : (
                        <>
                          <Text style={shared.sectionTitle}>Forma de pagamento</Text>
                          <View style={styles.options}>
                            {(['pix', 'card'] as const).map((method) => (
                              <Pressable key={method} accessibilityRole="radio" accessibilityState={{ checked: payment === method, disabled: busy }}
                                disabled={busy} onPress={() => { setPayment(method); setSubmitError(undefined) }}
                                style={[shared.secondary, styles.option, payment === method && styles.selected]}>
                                <Text style={shared.linkText}>{method === 'pix' ? 'Pix' : 'Cartão'}</Text>
                              </Pressable>
                            ))}
                          </View>
                          {payment === 'card' && (
                            <View style={shared.section}>
                              <Text style={shared.muted}>Parcelamento sem juros</Text>
                              <View style={styles.options}>
                                {[1, 2, 3].map((count) => (
                                  <Pressable key={count} accessibilityRole="radio" accessibilityLabel={count + ' parcelas'}
                                    accessibilityState={{ checked: installments === count, disabled: busy }}
                                    disabled={busy} onPress={() => { setInstallments(count); setSubmitError(undefined) }}
                                    style={[shared.secondary, styles.option, installments === count && styles.selected]}>
                                    <Text style={shared.linkText}>{count}×</Text>
                                  </Pressable>
                                ))}
                              </View>
                            </View>
                          )}
                          {submitError && <Text accessibilityRole="alert" style={shared.error}>{submitError}</Text>}
                          <Pressable accessibilityRole="button" accessibilityState={{ busy, disabled: busy }}
                            disabled={busy} onPress={() => void continueCheckout()}
                            style={[shared.primary, busy && shared.disabled]}>
                            <Text style={shared.primaryText}>{busy ? 'Preparando…' : 'Revisar pedido'}</Text>
                          </Pressable>
                        </>
                      )}
                </View>
              )}
            </>
          )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.line },
  cover: { width: 62, flexShrink: 0 },
  itemCopy: { flex: 1, minWidth: 0, gap: 5 },
  remove: { minHeight: 48, alignSelf: 'flex-start', justifyContent: 'center', paddingEnd: 12 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { flexGrow: 1, minWidth: 65 },
  selected: { backgroundColor: colors.recess, borderColor: colors.cream },
})
