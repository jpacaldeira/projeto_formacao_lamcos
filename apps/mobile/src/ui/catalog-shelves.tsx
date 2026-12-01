import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react'
import { LinearGradient } from 'expo-linear-gradient'
import { Link } from 'expo-router'
import {
  Animated, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions,
  type NativeScrollEvent, type NativeSyntheticEvent, type ViewStyle,
} from 'react-native'
import { bookAuthors, bookPrice, type Book } from '../lib/catalog'
import { BookCover } from './book-cover'
import { MotionPressable, nativeMotion, useMotionValue, useReducedMotion } from './motion'
import { colors, serif } from './theme'

const gap = 12
const webSnapTrack = Platform.OS === 'web' ? { scrollSnapType: 'x mandatory' } as ViewStyle : undefined
const webSnapCard = Platform.OS === 'web' ? { scrollSnapAlign: 'center' } as ViewStyle : undefined
const fadeStops = [colors.background, '#1b1b28d9', '#1b1b2866', '#1b1b2800'] as const
const fadeLocations = [0, 0.19, 0.6, 1] as const
const bookLabel = (book: Book) => [book.title, bookAuthors(book), bookPrice(book)].join(', ')

function EdgeFade({ edge, width, height, opacity }: {
  edge: 'left' | 'right'
  width: number
  height: number
  opacity?: Animated.AnimatedInterpolation<number>
}) {
  const from = edge === 'left' ? 0 : 1
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.fade, { [edge]: 0, width, height, opacity }]}
    >
      <LinearGradient colors={fadeStops} locations={fadeLocations}
        start={{ x: from, y: 0 }} end={{ x: 1 - from, y: 0 }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  )
}

export const CatalogBookLink = memo(function CatalogBookLink({ book, width, copyOpacity }: {
  book: Book
  width: number
  copyOpacity?: Animated.AnimatedInterpolation<number>
}) {
  return (
    <Link href={{ pathname: '/livros/[id]', params: { id: String(book.id) } }} asChild>
      <MotionPressable accessibilityRole="link" accessibilityLabel={bookLabel(book)}
        style={StyleSheet.flatten([styles.card, { width }])} android_ripple={{ color: '#fff5d61a' }}>
        <BookCover book={book} />
        <Animated.View style={[styles.cardCopy, { opacity: copyOpacity }]}>
          <Text numberOfLines={2} style={styles.bookTitle}>{book.title}</Text>
          <Text numberOfLines={1} style={styles.author}>{bookAuthors(book)}</Text>
          <Text style={styles.price}>{bookPrice(book)}</Text>
        </Animated.View>
      </MotionPressable>
    </Link>
  )
})

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>

function FeaturedBookCopy({ book }: { book: Book }) {
  return (
    <>
      <Text numberOfLines={2} style={styles.openingBook}>{book.title}</Text>
      <View style={styles.openingMetadata}>
        <Text numberOfLines={1} style={[styles.author, styles.openingAuthor]}>{bookAuthors(book)}</Text>
        <Text style={styles.openingPrice}>{bookPrice(book)}</Text>
      </View>
    </>
  )
}

export function FeaturedShelf({ books, width }: { books: Book[]; width: number }) {
  const reduced = useReducedMotion()
  const { height, fontScale } = useWindowDimensions()
  const landscape = width >= 570 && height <= 500
  const stageWidth = Math.min(landscape ? Math.round(width * 0.57) : width, 560)
  const cardWidth = Math.round(Math.min(stageWidth * 0.47, landscape ? height * 0.29 : 188))
  const cardHeight = cardWidth * 1.5
  const stageHeight = cardHeight + 36
  const step = cardWidth + 2
  const count = books.length
  const visibleNeighbors = Math.ceil((stageWidth - cardWidth) / (2 * step))
  const repeats = count > 1 ? Math.max(count, visibleNeighbors + 2) : 0
  const first = Math.floor(count / 2)
  const [selection, setSelection] = useState(first)
  const selectedIndex = useRef(first)
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const initializedLayout = useRef('')
  const touching = useRef(false)
  const pendingSnap = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const initialOffset = useMemo(() => ({ x: (repeats + selectedIndex.current) * step, y: 0 }), [repeats, step])
  const lastOffset = useRef(initialOffset.x)
  const offset = useMotionValue(initialOffset.x)
  const logicalIndex = useCallback((slot: number) => ((slot - repeats) % count + count) % count, [count, repeats])
  const coordinates = useMemo(
    () => Array.from({ length: count + 2 * repeats }, (_, slot) => step * slot),
    [count, repeats, step],
  )

  const coverStyles = useMemo(() => reduced || count < 2 ? [] : coordinates.map((x) => {
    const range = [x - step, x - step / 2, x, x + step / 2, x + step]
    return {
      opacity: offset.interpolate({ inputRange: range, outputRange: [0.72, 0.86, 1, 0.86, 0.72], extrapolate: 'clamp' }),
      transform: [
        { translateY: offset.interpolate({ inputRange: range, outputRange: [12, 5, 0, 5, 12], extrapolate: 'clamp' }) },
        { rotate: offset.interpolate({ inputRange: range, outputRange: ['10deg', '4deg', '0deg', '-4deg', '-10deg'], extrapolate: 'clamp' }) },
        { scale: offset.interpolate({ inputRange: range, outputRange: [0.84, 0.93, 1, 0.93, 0.84], extrapolate: 'clamp' }) },
      ],
    }
  }), [coordinates, count, offset, reduced, step])

  const dotStyles = useMemo(() => reduced || count < 2 ? [] : Array.from({ length: count }, (_, index) => (
    {
      opacity: offset.interpolate({
        inputRange: coordinates, outputRange: coordinates.map((_, slot) => logicalIndex(slot) === index ? 1 : 0.45),
        extrapolate: 'clamp',
      }),
      transform: [{ scaleX: offset.interpolate({
        inputRange: coordinates, outputRange: coordinates.map((_, slot) => logicalIndex(slot) === index ? 3.2 : 1),
        extrapolate: 'clamp',
      }) }],
    }
  )), [coordinates, count, logicalIndex, offset, reduced])

  const captionOpacities = useMemo(() => reduced || count < 2 ? [] : books.map((_, index) => {
    const inputRange: number[] = []
    const outputRange: number[] = []
    coordinates.forEach((x, slot) => {
      if (logicalIndex(slot) !== index) return
      inputRange.push(x - step / 2, x - step * 0.16, x + step * 0.16, x + step / 2)
      outputRange.push(0, 1, 1, 0)
    })
    return offset.interpolate({ inputRange, outputRange, extrapolate: 'clamp' })
  }), [books, coordinates, count, logicalIndex, offset, reduced, step])

  const center = useCallback((slot: number, animated: boolean) => {
    clearTimeout(pendingSnap.current)
    scroll.current?.scrollTo({ x: slot * step, animated })
  }, [step])

  const positionInitialBook = useCallback(() => {
    const layout = stageWidth + ':' + step + ':' + repeats
    if (initializedLayout.current === layout) return
    initializedLayout.current = layout
    const slot = selectedIndex.current + repeats
    lastOffset.current = slot * step
    offset.setValue(lastOffset.current)
    center(slot, false)
  }, [center, offset, repeats, stageWidth, step])

  const settle = useCallback((x: number) => {
    if (touching.current) return
    const slot = Math.max(0, Math.min(coordinates.length - 1, Math.round(x / step)))
    if (Math.abs(x - slot * step) > 2) return
    const active = logicalIndex(slot)
    if (selectedIndex.current !== active) {
      selectedIndex.current = active
      setSelection(active)
    }
    // Keep a full loop in either direction before moving back to the middle.
    const lastSafeSlot = coordinates.length - 1 - visibleNeighbors
    if (count > 1 && (slot <= visibleNeighbors || slot >= lastSafeSlot)) {
      center(active + repeats, false)
    }
  }, [center, coordinates.length, count, logicalIndex, repeats, step, visibleNeighbors])

  const scheduleSettle = useCallback(() => {
    clearTimeout(pendingSnap.current)
    if (!touching.current) pendingSnap.current = setTimeout(() => settle(lastOffset.current), 115)
  }, [settle])

  const onScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { x: offset } } }], {
    useNativeDriver: nativeMotion,
    listener: (event: ScrollEvent) => {
      lastOffset.current = event.nativeEvent.contentOffset.x
      scheduleSettle()
    },
  }), [offset, scheduleSettle])

  useEffect(() => () => clearTimeout(pendingSnap.current), [scheduleSettle])


  function beginTouch() {
    touching.current = true
    clearTimeout(pendingSnap.current)
  }

  function endTouch() {
    touching.current = false
    scheduleSettle()
  }

  function selectBook(index: number) {
    const current = lastOffset.current / step
    let closest = index + repeats
    for (const slot of [closest - count, closest + count]) {
      if (slot < visibleNeighbors || slot >= coordinates.length - visibleNeighbors) continue
      if (Math.abs(slot - current) < Math.abs(closest - current)) closest = slot
    }
    center(closest, !reduced)
  }

  const fadeWidth = Math.round(Math.min(stageWidth * 0.15, 68))
  const heading = (
    <Text accessibilityRole="header"
      style={[styles.openingTitle, (stageWidth < 380 || landscape) && styles.narrowTitle]}>
      Só mais{stageWidth <= 430 || landscape ? '\n' : ' '}<Text style={styles.titleItalic}>um capítulo.</Text>
    </Text>
  )
  const covers = (
    <View style={[styles.openingStage, { width: stageWidth, height: stageHeight }]} testID="featured-stage">
      <Animated.ScrollView
        ref={scroll}
        testID="featured-track"
        horizontal
        bounces={false}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        disableIntervalMomentum
        snapToOffsets={coordinates}
        scrollEventThrottle={16}
        scrollEnabled={count > 1}
        contentOffset={initialOffset}
        removeClippedSubviews={false}
        onTouchStart={beginTouch}
        onTouchEnd={endTouch}
        onTouchCancel={endTouch}
        contentContainerStyle={{ gap: 2, paddingHorizontal: (stageWidth - cardWidth) / 2, paddingTop: 10 }}
        onContentSizeChange={positionInitialBook}
        onScroll={onScroll}
        onMomentumScrollEnd={scheduleSettle}
        onScrollEndDrag={endTouch}
        style={webSnapTrack}
      >
        {coordinates.map((_, slot) => {
          const index = logicalIndex(slot)
          const book = books[index]
          const copy = slot < repeats || slot >= repeats + count
          return (
            <View key={slot} style={[{ width: cardWidth, height: cardHeight }, webSnapCard]}>
              <Animated.View style={coverStyles[slot]}>
                <Link href={{ pathname: '/livros/[id]', params: { id: String(book.id) } }} asChild>
                  <Pressable accessibilityRole="link" accessibilityLabel={'Ver detalhes de ' + book.title}
                    accessible={!copy} aria-hidden={copy} tabIndex={copy ? -1 : 0}
                    importantForAccessibility={copy ? 'no-hide-descendants' : 'auto'}>
                    <BookCover book={book} />
                  </Pressable>
                </Link>
              </Animated.View>
            </View>
          )
        })}
      </Animated.ScrollView>
      {count > 1 && <>
        <EdgeFade edge="left" width={fadeWidth} height={stageHeight} />
        <EdgeFade edge="right" width={fadeWidth} height={stageHeight} />
      </>}
    </View>
  )
  const indicators = count > 1 && (
    <View style={styles.dots} testID="featured-indicators">
      {books.map((book, index) => (
        <Pressable key={book.id} accessibilityRole="button" accessibilityLabel={'Destacar ' + book.title}
          aria-pressed={index === selection} style={styles.dotTarget}
          onPress={() => selectBook(index)}>
          <Animated.View style={[styles.dot, reduced
            ? index === selection && styles.dotSelected
            : dotStyles[index]]} />
        </Pressable>
      ))}
    </View>
  )
  const details = (
    <View style={[styles.caption, { minHeight: 73 * Math.max(1, fontScale) }]} testID="featured-caption">
      {books.map((book, index) => {
        const selected = index === selection
        return (
          <Animated.View key={book.id} pointerEvents={selected ? 'auto' : 'none'}
            aria-hidden={!selected} importantForAccessibility={selected ? 'auto' : 'no-hide-descendants'}
            style={[styles.captionLayer, !selected && StyleSheet.absoluteFill, {
              opacity: captionOpacities[index] ?? (selected ? 1 : 0),
            }]}>
            <Link href={{ pathname: '/livros/[id]', params: { id: String(book.id) } }} asChild>
              <MotionPressable accessibilityRole="link" accessibilityLabel={bookLabel(book)}
                tabIndex={selected ? 0 : -1} style={styles.openingCopy}>
                <FeaturedBookCopy book={book} />
              </MotionPressable>
            </Link>
          </Animated.View>
        )
      })}
    </View>
  )

  return landscape ? (
    <View style={[styles.opening, styles.openingLandscape]}>
      <View style={styles.landscapeCopy}>{heading}{details}</View>
      <View>{covers}{indicators}</View>
    </View>
  ) : <View style={styles.opening}>{heading}{covers}{indicators}{details}</View>
}

export function CatalogShelf({ title, books, width, onExplore }: {
  title: string
  books: Book[]
  width: number
  onExplore?: () => void
}) {
  const offset = useMotionValue(0)
  const cardWidth = Math.min(146, Math.round(width / 2.43))
  const coverHeight = cardWidth * 1.5
  const max = Math.max(0, books.length * (cardWidth + gap) - gap - width)
  const fadeDistance = Math.min(44, max)
  const onScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { x: offset } } }], {
    useNativeDriver: nativeMotion,
  }), [offset])
  const copyOpacity = useMemo(() => max === 0 ? [] : books.map((_, index) => {
    const left = index * (cardWidth + gap)
    const enters = left + cardWidth - width
    return offset.interpolate({
      inputRange: [enters - 36, enters, left, left + 36],
      outputRange: [0, 1, 1, 0],
      extrapolate: 'clamp',
    })
  }), [books, cardWidth, max, offset, width])

  if (!books.length) return null
  return (
    <View style={styles.catalogShelf}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.shelfTitle}>{title}</Text>
        {onExplore && (
          <MotionPressable accessibilityRole="button" onPress={onExplore} style={styles.shelfAction}>
            <Text style={styles.actionLabel}>Ver categoria</Text>
          </MotionPressable>
        )}
      </View>
      <View testID="catalog-shelf">
        <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="normal"
          contentContainerStyle={{ gap }} onScroll={onScroll} scrollEventThrottle={16}>
          {books.map((book, index) => (
            <CatalogBookLink key={book.id} book={book} width={cardWidth} copyOpacity={copyOpacity[index]} />
          ))}
        </Animated.ScrollView>
        {max > 0 && <>
          <EdgeFade edge="left" width={38} height={coverHeight}
            opacity={offset.interpolate({ inputRange: [0, fadeDistance], outputRange: [0, 1], extrapolate: 'clamp' })} />
          <EdgeFade edge="right" width={48} height={coverHeight}
            opacity={offset.interpolate({ inputRange: [max - fadeDistance, max], outputRange: [1, 0], extrapolate: 'clamp' })} />
        </>}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  opening: { alignItems: 'center', marginTop: 10, marginBottom: 36, gap: 2 },
  openingLandscape: { flexDirection: 'row', gap: 16, marginTop: 0, marginBottom: 20 },
  landscapeCopy: { flex: 1, minWidth: 0 },
  openingTitle: {
    alignSelf: 'stretch', fontFamily: serif, color: colors.cream, fontSize: 47, lineHeight: 48,
    letterSpacing: -1.3, textAlign: 'center', paddingHorizontal: 4, marginBottom: 10,
  },
  narrowTitle: { fontSize: 40, lineHeight: 43 },
  titleItalic: { fontStyle: 'italic' },
  openingStage: { overflow: 'hidden' },
  dots: { flexDirection: 'row', justifyContent: 'center', minHeight: 44, marginTop: -8 },
  dotTarget: { width: 48, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.muted },
  dotSelected: { width: 16, backgroundColor: colors.cream },
  caption: { alignSelf: 'stretch', position: 'relative', alignItems: 'center' },
  captionLayer: { width: '100%', alignItems: 'center' },
  openingCopy: { width: '100%', maxWidth: 360, minHeight: 48, paddingHorizontal: 8, alignItems: 'center', gap: 6 },
  openingBook: { color: colors.cream, fontSize: 19, lineHeight: 24, fontWeight: '600', textAlign: 'center' },
  openingMetadata: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 10 },
  openingAuthor: { flexShrink: 1 },
  openingPrice: { color: colors.cream, fontSize: 14, lineHeight: 19, fontWeight: '600' },
  fade: { position: 'absolute', top: 0 },
  catalogShelf: { marginBottom: 19 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12 },
  shelfTitle: { color: colors.cream, fontFamily: serif, fontSize: 24, lineHeight: 29, flexShrink: 1 },
  shelfAction: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 6 },
  actionLabel: { color: colors.cream, fontSize: 14, fontWeight: '600' },
  card: { marginBottom: 14 },
  cardCopy: { gap: 4, paddingTop: 9, paddingHorizontal: 3 },
  bookTitle: { color: colors.cream, fontSize: 15, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  author: { color: colors.muted, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  price: { color: colors.text, fontSize: 14, lineHeight: 19, fontWeight: '600', textAlign: 'center' },
})
