export function safeLogError(error: unknown) {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : null
  // Erros do PostgreSQL e de serviços externos podem incluir valores privados em detalhes e mensagens.
  return { code: typeof code === 'string' && /^[A-Z0-9_]{1,64}$/.test(code) ? code : 'UNCLASSIFIED' }
}
