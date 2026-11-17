import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
export const money = (cents: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100)
export function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim()
}
export function safeReturnTo(path: string) {
  if (!path.startsWith('/') || path.startsWith('//') || /[\u0000-\u001f\u007f\\]/.test(path))
    return '/biblioteca'
  try {
    const base = 'https://orelha.invalid'
    const url = new URL(path, base)
    return url.origin === base ? url.pathname + url.search + url.hash : '/biblioteca'
  } catch {
    return '/biblioteca'
  }
}
export function installments(total: number, count: number) {
  const n = Math.max(1, Math.min(3, Math.floor(count)))
  return Array.from({ length: n }, (_, i) => Math.floor(total / n) + (i < total % n ? 1 : 0))
}
