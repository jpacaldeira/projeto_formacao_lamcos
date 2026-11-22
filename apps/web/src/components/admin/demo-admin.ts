export const demoPublishedBooks = 10

export const demoUsers = [
  { name: 'Clara Alves', email: 'clara@example.test', role: 'Leitora', status: 'Ativo' },
  { name: 'Rafael Lima', email: 'rafael@example.test', role: 'Leitor', status: 'Ativo' },
  { name: 'Beatriz Nunes', email: 'beatriz@example.test', role: 'Leitora', status: 'Ativo' },
  { name: 'Lucas Costa', email: 'lucas@example.test', role: 'Leitor', status: 'Inativo' },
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
