import { useState } from 'react'
import { Image } from 'expo-image'
import { StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { bookAuthors, coverSource, type Book } from '../lib/catalog'
import { colors, serif } from './theme'

export function BookCover({ book, style }: { book: Book; style?: ViewStyle }) {
  const uri = coverSource(book.coverUrl)
  const [failedBook, setFailedBook] = useState<Book>()
  return (
    <View style={[styles.cover, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {uri && failedBook !== book ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          cachePolicy="memory-disk"
          recyclingKey={String(book.id)}
          onError={() => setFailedBook(book)}
        />
      ) : (
        <View style={styles.paper}>
          <Text style={styles.fallbackTitle} numberOfLines={4}>{book.title}</Text>
          <Text style={styles.fallbackAuthor} numberOfLines={2}>{bookAuthors(book)}</Text>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  cover: { width: '100%', aspectRatio: 2 / 3, backgroundColor: colors.recess, borderRadius: 7, overflow: 'hidden' },
  paper: {
    flex: 1, backgroundColor: '#e4d8ba', padding: 12, borderLeftColor: '#b9a989',
    borderLeftWidth: 3, justifyContent: 'space-between', gap: 10,
  },
  fallbackTitle: { fontFamily: serif, fontSize: 20, lineHeight: 23, color: colors.ink },
  fallbackAuthor: { color: colors.ink, fontSize: 11, lineHeight: 15 },
})
