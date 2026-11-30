import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useFocusEffect } from 'expo-router'
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { ApiError } from '../lib/api'
import { getBookReviews, getOwnReview, removeReview, saveReview, type OwnReview, type PublicReview } from '../lib/reviews'
import { useSession } from '../lib/session'
import { Avatar } from './avatar'
import { checkoutStyles as shared } from './checkout'
import { Status } from './status'
import { colors, serif } from './theme'

const stars = [1, 2, 3, 4, 5]
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' })

export function ReviewStars({ rating }: { rating: number }) {
  return <Text accessibilityLabel={rating + ' de 5 estrelas'} style={styles.stars}>
    {stars.map((star) => star <= rating ? '★' : '☆').join('')}
  </Text>
}

export function BookReviews({ bookId }: { bookId: number }) {
  const [page, setPage] = useState(1)
  const [focused, setFocused] = useState(false)
  const [result, setResult] = useState<{ reviews: PublicReview[]; lastPage: number }>()
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(true)
  const [attempt, setAttempt] = useState(0)

  useFocusEffect(useCallback(() => {
    setPage(1)
    setResult(undefined)
    setFocused(true)
    return () => setFocused(false)
  }, []))

  useEffect(() => {
    if (!focused) return
    const controller = new AbortController()
    setBusy(true)
    setError(undefined)
    getBookReviews(bookId, page, controller.signal).then(({ data, metadata }) => {
      if (controller.signal.aborted) return
      setResult((current) => ({
        reviews: [...new Map([...(page === 1 ? [] : current?.reviews ?? []), ...data].map((review) => [review.id, review])).values()],
        lastPage: metadata.lastPage,
      }))
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Tente novamente.')
    }).finally(() => { if (!controller.signal.aborted) setBusy(false) })
    return () => controller.abort()
  }, [attempt, bookId, focused, page])

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.title}>Avaliações</Text>
      {result?.reviews.map((review) => {
        const name = review.reader?.fullName || (review.reader ? 'Leitor da Orelha' : 'Perfil privado')
        const identity = <><Avatar name={name} path={review.reader?.avatarUrl} /><Text style={styles.name}>{name}</Text></>
        return (
          <View key={review.id} style={styles.review}>
            {review.reader ? (
              <Link href={{ pathname: '/leitores/[id]', params: { id: String(review.reader.id) } }} asChild>
                <Pressable accessibilityRole="link" accessibilityLabel={'Ver perfil de ' + name} style={styles.identity}>{identity}</Pressable>
              </Link>
            ) : <View style={styles.identity}>{identity}</View>}
            <View style={styles.metadata}>
              <ReviewStars rating={review.rating} />
              <Text style={shared.muted}>{date.format(new Date(review.createdAt))}</Text>
            </View>
            {review.comment && <Text style={styles.comment}>{review.comment}</Text>}
          </View>
        )
      })}
      {busy ? <Text accessibilityLiveRegion="polite" style={shared.muted}>Carregando avaliações…</Text>
        : error ? <Status title="Avaliações indisponíveis" message={error} retry={() => setAttempt((value) => value + 1)} />
          : !result?.reviews.length ? <Text style={shared.muted}>Este livro ainda não recebeu avaliações.</Text>
            : page < result.lastPage ? (
              <Pressable accessibilityRole="button" style={shared.secondary} onPress={() => setPage((value) => value + 1)}>
                <Text style={shared.linkText}>Mais avaliações</Text>
              </Pressable>
            ) : null}
    </View>
  )
}

export function ReviewEditor({ bookId, token }: { bookId: number; token: string }) {
  const { expireSession } = useSession()
  const [review, setReview] = useState<OwnReview | null>()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string>()
  const [notice, setNotice] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const saving = useRef(false)

  function restore(value: OwnReview | null) {
    setReview(value)
    setRating(value?.rating ?? 0)
    setComment(value?.comment ?? '')
  }

  useFocusEffect(useCallback(() => {
    const controller = new AbortController()
    getOwnReview(bookId, token, controller.signal).then((value) => {
      if (!controller.signal.aborted) { restore(value); setError(undefined) }
    }).catch((failure: unknown) => {
      if (controller.signal.aborted) return
      if (failure instanceof ApiError && failure.status === 401) void expireSession(token).catch(() => undefined)
      else setError(failure instanceof Error ? failure.message : 'Confira a conexão.')
    })
    return () => controller.abort()
  }, [attempt, bookId, expireSession, token]))

  async function submit(remove: boolean) {
    if (saving.current || review === undefined || (!remove && !rating)) return
    saving.current = true
    setBusy(true)
    setError(undefined)
    setNotice(undefined)
    try {
      if (remove) {
        await removeReview(bookId, token)
        restore(null)
        setNotice('Avaliação removida.')
      } else {
        restore(await saveReview(bookId, token, review ? 'PATCH' : 'POST', rating, comment))
        setNotice(review ? 'Avaliação atualizada.' : 'Avaliação publicada.')
      }
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) void expireSession(token).catch(() => undefined)
      else setError(failure instanceof Error ? failure.message : 'Não foi possível salvar.')
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  const [confirming, setConfirming] = useState(false)
  const disabled = busy || !rating || (review?.rating === rating && (review.comment ?? '') === comment.trim())
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.title}>Minha avaliação</Text>
      {review === undefined ? (error
        ? <Status title="Não foi possível consultar sua avaliação" message={error} retry={() => setAttempt((value) => value + 1)} />
        : <Text style={shared.muted}>Carregando sua avaliação…</Text>) : (
        <>
          {review?.moderationStatus === 'hidden' && <Text style={shared.muted}>Avaliação oculta pela moderação. {review.hiddenReason}</Text>}
          <View style={styles.rating}>
            {stars.map((star) => (
              <Pressable key={star} accessibilityRole="radio" accessibilityLabel={star + (star === 1 ? ' estrela' : ' estrelas')}
                accessibilityState={{ checked: rating === star }} disabled={busy}
                onPress={() => setRating(star)} style={styles.starButton}>
                <Text style={styles.star}>{star <= rating ? '★' : '☆'}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput accessibilityLabel="Comentário (opcional)" placeholder="Comentário (opcional)" textAlignVertical="top"
            placeholderTextColor={colors.muted} multiline maxLength={1000} editable={!busy} value={comment}
            onChangeText={setComment} style={styles.input} />
          {error && <Text accessibilityRole="alert" style={shared.error}>{error}</Text>}
          {notice && <Text accessibilityLiveRegion="polite" style={shared.linkText}>{notice}</Text>}
          <Pressable accessibilityRole="button" disabled={disabled} onPress={() => void submit(false)}
            style={[shared.primary, disabled && shared.disabled]}>
            <Text style={shared.primaryText}>{busy ? 'Salvando…' : review ? 'Salvar avaliação' : 'Publicar avaliação'}</Text>
          </Pressable>
          {review && (
            <Pressable accessibilityRole="button" disabled={busy} style={shared.back} onPress={() => {
              if (Platform.OS === 'web') setConfirming(true)
              else Alert.alert('Remover avaliação?', 'Sua nota e comentário serão removidos.', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Remover', style: 'destructive', onPress: () => void submit(true) },
              ])
            }}><Text style={shared.error}>Remover avaliação</Text></Pressable>
          )}
          {confirming && (
            <View style={styles.metadata}>
              <Pressable accessibilityRole="button" style={shared.secondary} onPress={() => setConfirming(false)}>
                <Text style={shared.linkText}>Manter avaliação</Text>
              </Pressable>
              <Pressable accessibilityRole="button" style={shared.secondary} onPress={() => { setConfirming(false); void submit(true) }}>
                <Text style={shared.error}>Confirmar remoção</Text>
              </Pressable>
            </View>
          )}
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  section: { marginTop: 24, paddingTop: 18, borderTopWidth: 1, borderColor: colors.line, gap: 12 },
  title: { color: colors.cream, fontFamily: serif, fontSize: 25 },
  review: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, gap: 8 },
  identity: { alignSelf: 'flex-start', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingEnd: 8 },
  name: { color: colors.text, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  metadata: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  stars: { color: colors.cream, fontSize: 17, letterSpacing: 1 },
  comment: { color: colors.text, fontSize: 15, lineHeight: 23 },
  rating: { flexDirection: 'row', flexWrap: 'wrap' },
  starButton: { minWidth: 48, minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  star: { color: colors.cream, fontSize: 27 },
  input: { color: colors.text, backgroundColor: colors.recess, fontSize: 16, minHeight: 100, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12 },
})
