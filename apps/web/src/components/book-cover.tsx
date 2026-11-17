import type { CSSProperties } from 'react'
import type { Book } from '@/lib/books'
import { cn } from '@/lib/utils'
export function BookCover({
  book,
  className,
  miniature = false,
}: {
  book: Book
  className?: string
  miniature?: boolean
}) {
  return (
    <div
      aria-hidden="true"
      className={cn('book-cover', className, miniature && 'is-miniature')}
      data-art={book.art}
      style={{ '--cover-bg': book.color, '--cover-ink': book.ink } as CSSProperties}
    >
      <span className="cover-edition">{book.category}</span>
      <span className="cover-name">{book.title}</span>
      <span className="cover-drawing" />
      <span className="cover-author">{book.author}</span>
    </div>
  )
}
