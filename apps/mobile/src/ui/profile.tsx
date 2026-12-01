import { useState } from 'react'
import { LinearGradient } from 'expo-linear-gradient'
import { Link } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { bookAuthors } from '../lib/catalog'
import type { ReaderProfile } from '../lib/profile'
import { Avatar } from './avatar'
import { BookCover } from './book-cover'
import { checkoutStyles as shared } from './checkout'
import { ReviewStars } from './reviews'
import { colors, serif } from './theme'
import { MotionPressable } from './motion'

const memberSince = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })

export function ProfileView({ profile, owner }: {
  profile: ReaderProfile
  owner?: { token: string; avatarVersion?: string; isPublic: boolean; books: number | null; loading: boolean }
}) {
  const name = profile.fullName || 'Leitor da Orelha'
  const [limit, setLimit] = useState(5)
  const date = new Date(profile.createdAt)
  return (
    <>
      <View style={styles.identity}>
        <LinearGradient colors={[colors.surface, colors.surface, '#383149']} locations={[0, 0.55, 1]}
          start={{ x: 0, y: 0.4 }} end={{ x: 1, y: 0.7 }} style={StyleSheet.absoluteFill} />
        <View style={styles.person}>
          <Avatar name={name} path={profile.avatarUrl} token={owner?.token} size={72} version={owner?.avatarVersion} />
          <View style={styles.personCopy}>
            <Text accessibilityRole="header" style={styles.name}>{name}</Text>
            {Number.isFinite(date.getTime()) && <Text style={shared.muted}>Desde {memberSince.format(date)}</Text>}
          </View>
        </View>
        {(profile.readCount !== null || owner?.books != null) && (
          <View style={styles.stats}>
            {profile.readCount !== null && <View style={styles.stat}><Text style={styles.count}>{profile.readCount}</Text><Text style={shared.muted}>Concluídos</Text></View>}
            {owner?.books != null && <View style={styles.stat}><Text style={styles.count}>{owner.books}</Text><Text style={shared.muted}>Na biblioteca</Text></View>}
          </View>
        )}
        {owner && <View style={styles.actions}>
          <Link href="/conta" asChild>
            <MotionPressable accessibilityRole="link" style={styles.edit}><Text style={shared.primaryText}>Editar perfil</Text></MotionPressable>
          </Link>
          {owner.isPublic && (
            <Link href={{ pathname: '/leitores/[id]', params: { id: String(profile.id) } }} asChild>
              <MotionPressable accessibilityRole="link" style={shared.secondary}><Text style={shared.linkText}>Ver perfil público</Text></MotionPressable>
            </Link>
          )}
        </View>}
      </View>
      {(owner || profile.favoriteBook || profile.favoriteAuthor) && (
        <View style={shared.section}>
          <Text accessibilityRole="header" style={styles.heading}>Histórias que ficam</Text>
          {profile.favoriteBook && (
            <Link href={{ pathname: '/livros/[id]', params: { id: String(profile.favoriteBook.id) } }} asChild>
              <MotionPressable accessibilityRole="link" style={styles.favorite}>
                <BookCover book={profile.favoriteBook} style={styles.cover} compact />
                <View style={styles.personCopy}>
                  <Text style={shared.muted}>Livro favorito</Text>
                  <Text style={styles.favoriteTitle}>{profile.favoriteBook.title}</Text>
                  <Text style={shared.muted}>{bookAuthors(profile.favoriteBook)}</Text>
                </View>
              </MotionPressable>
            </Link>
          )}
          {profile.favoriteAuthor && (
            <View style={styles.favorite}>
              <Avatar name={profile.favoriteAuthor.name} size={46} />
              <View style={styles.personCopy}><Text style={shared.muted}>Autor favorito</Text><Text style={styles.favoriteTitle}>{profile.favoriteAuthor.name}</Text></View>
            </View>
          )}
          {owner && !profile.favoriteAuthor && !profile.favoriteBook && (
            <Link href="/conta" asChild>
              <MotionPressable accessibilityRole="link" style={shared.secondary}><Text style={shared.linkText}>Escolher favoritos</Text></MotionPressable>
            </Link>
          )}
        </View>
      )}
      <View style={shared.section}>
        <View style={styles.reviewHead}>
          <Text accessibilityRole="header" style={styles.heading}>Avaliações</Text>
          {!owner?.loading && <Text style={shared.muted}>{profile.reviews.length} {profile.reviews.length === 1 ? 'avaliação' : 'avaliações'}</Text>}
        </View>
        {owner?.loading && !profile.reviews.length ? <Text style={shared.muted}>Carregando avaliações…</Text>
          : !profile.reviews.length ? <Text style={shared.muted}>{owner ? 'Avalie os livros da sua biblioteca.' : 'Este leitor ainda não compartilhou avaliações.'}</Text>
            : profile.reviews.slice(0, limit).map((review) => (
              <Link key={review.id} href={owner
                ? { pathname: '/meus-livros/[id]', params: { id: String(review.bookId) } }
                : { pathname: '/livros/[id]', params: { id: String(review.bookId) } }} asChild>
                <Pressable accessibilityRole="link" style={styles.review}>
                  <Text style={shared.sectionTitle}>{review.bookTitle}</Text>
                  {review.bookAuthor && <Text style={shared.muted}>{review.bookAuthor}</Text>}
                  <ReviewStars rating={review.rating} />
                  {review.comment && <Text style={styles.comment}>{review.comment}</Text>}
                </Pressable>
              </Link>
            ))}
        {limit < profile.reviews.length && <MotionPressable accessibilityRole="button" style={shared.secondary} onPress={() => setLimit(limit + 5)}>
          <Text style={shared.linkText}>Mais avaliações</Text>
        </MotionPressable>}
      </View>
      {owner && <Link href="/biblioteca" asChild>
        <MotionPressable accessibilityRole="link" style={shared.secondary}><Text style={shared.linkText}>Abrir Meus livros</Text></MotionPressable>
      </Link>}
    </>
  )
}

const styles = StyleSheet.create({
  identity: { overflow: 'hidden', borderRadius: 18, padding: 18, gap: 16 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  personCopy: { flex: 1, minWidth: 0, gap: 5 },
  name: { color: colors.cream, fontFamily: serif, fontSize: 32, letterSpacing: -0.6 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 26, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  stat: { gap: 2 },
  count: { fontFamily: serif, color: colors.cream, fontSize: 26 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  edit: { ...shared.primary, minHeight: 48, paddingHorizontal: 12 },
  heading: { color: colors.cream, fontFamily: serif, fontSize: 25 },
  favorite: { padding: 14, borderRadius: 14, backgroundColor: colors.surface, gap: 12, flexDirection: 'row', alignItems: 'center' },
  cover: { width: 56 },
  favoriteTitle: { color: colors.cream, fontFamily: serif, fontSize: 22 },
  reviewHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  review: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: 12, gap: 5 },
  comment: { color: colors.text, fontSize: 15, lineHeight: 23 },
})
