import Book from '#models/book'
import User from '#models/user'

export async function commerceReferences(userIds: number[], bookIds: number[]) {
  const [users, books] = await Promise.all([
    userIds.length
      ? User.query()
          .whereIn('id', [...new Set(userIds)])
          .select('id', 'full_name', 'is_active')
      : [],
    bookIds.length
      ? Book.query()
          .whereIn('id', [...new Set(bookIds)])
          .select('id', 'title', 'status', 'deleted_at')
      : [],
  ])
  return {
    accounts: new Map(users.map((user) => [
      user.id, { name: user.fullName, active: user.isActive },
    ])),
    books: new Map(books.map((book) => [
      book.id, { title: book.title, status: book.deletedAt ? 'deleted' as const : book.status },
    ])),
  }
}
