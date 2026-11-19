import { books } from '@/lib/books'

export type DirectoryEntry = { id: number; name: string; description: string }
export type DirectoryKind = 'autores' | 'categorias'

function entries(names: string[], descriptions: Record<string, string>): DirectoryEntry[] {
  return [...new Set(names)].map((name, index) => ({
    id: index + 1,
    name,
    description: descriptions[name] ?? '',
  }))
}

export const demoAuthors = entries(books.map((book) => book.author), {
  'Marina Costa': 'Escreve sobre memória, família e cidades à beira-mar.',
  'André Lima': 'Autor de romances e histórias de mistério.',
  'Lia Martins': 'Escreve fantasia, com cidades imaginárias e bibliotecas no centro das histórias.',
  'Clara Nunes': 'Escreve contos e romances sobre as pequenas mudanças do cotidiano.',
  'Rafael Dias': 'Autor de contos e narrativas sobre viagens e reencontros.',
})
export const demoCategories = entries(books.map((book) => book.category), {
  Romance: 'Narrativas longas centradas em personagens e suas relações.',
  Fantasia: 'Histórias com magia, mundos imaginários e acontecimentos sobrenaturais.',
  Contos: 'Narrativas curtas, reunidas em coletâneas ou publicadas individualmente.',
  Mistério: 'Histórias que giram em torno de um enigma.',
  Literatura: 'Ficção literária e obras de interesse geral.',
  Suspense: 'Histórias que criam tensão em torno de uma ameaça ou descoberta.',
})

export const demoCatalog = books.map((book) => ({
  ...book,
  authorId: demoAuthors.find((entry) => entry.name === book.author)!.id,
  categoryId: demoCategories.find((entry) => entry.name === book.category)!.id,
  draft: ['As formas do tempo', 'Um lugar no horizonte'].includes(book.title),
}))

export const demoOrders = [
  { id: 1058, name: 'Clara Alves', date: '19 nov.', amount: 3490, status: 'Pago', books: 'O jardim das horas', payment: 'Pix' },
  { id: 1057, name: 'Rafael Lima', date: '19 nov.', amount: 8180, status: 'Pendente', books: 'A cidade que dormia, Depois da última estação', payment: 'Cartão · 3 parcelas' },
  { id: 1056, name: 'Beatriz Nunes', date: '18 nov.', amount: 3990, status: 'Pago', books: 'A biblioteca dos ventos', payment: 'Cartão' },
  { id: 1055, name: 'Lucas Costa', date: '18 nov.', amount: 4190, status: 'Estornado', books: 'A última luz da casa', payment: 'Pix' },
]

export const demoUsers = [
  { name: 'Clara Alves', email: 'clara@example.test', role: 'Leitora', status: 'Ativo' },
  { name: 'Rafael Lima', email: 'rafael@example.test', role: 'Leitor', status: 'Ativo' },
  { name: 'Beatriz Nunes', email: 'beatriz@example.test', role: 'Leitora', status: 'Ativo' },
  { name: 'Lucas Costa', email: 'lucas@example.test', role: 'Leitor', status: 'Inativo' },
]

export const demoReviews = [
  { reader: 'Clara Alves', book: 'O jardim das horas', rating: '5 de 5', comment: 'Gostei de como a história vai mudando a cada estação.' },
  { reader: 'Beatriz Nunes', book: 'A cidade que dormia', rating: '4 de 5', comment: 'A cidade foi minha parte favorita do livro.' },
]

export const salesPeriods = {
  week: {
    name: 'Últimos 7 dias', dates: ['13', '15', '17', '19 nov.'], unit: 'R$ por dia',
    values: [6280, 9670, 7630, 14560, 11440, 19410, 15270], top: 240, paid: 19,
  },
  month: {
    name: 'Últimos 30 dias', dates: ['22 out.', '29 out.', '5 nov.', '12 nov.', '19 nov.'], unit: 'R$ por semana',
    values: [28850, 53740, 41280, 62160, 84260], top: 1000, paid: 61,
  },
}

export function salesTotal(values: number[]) {
  return values.reduce((amount, value) => amount + value, 0)
}
