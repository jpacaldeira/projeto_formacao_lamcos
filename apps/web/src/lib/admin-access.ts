export const adminAccess = {
  admin: ['visao-geral', 'livros', 'autores', 'categorias', 'pedidos', 'licencas', 'usuarios', 'avaliacoes', 'relatorios'],
  editor: ['livros', 'autores', 'categorias'],
  support: ['pedidos', 'licencas', 'avaliacoes'],
} as const

export type StaffRole = keyof typeof adminAccess
export type AdminSection = (typeof adminAccess)[StaffRole][number]

export function isStaffRole(role: unknown): role is StaffRole {
  return typeof role === 'string' && Object.hasOwn(adminAccess, role)
}
