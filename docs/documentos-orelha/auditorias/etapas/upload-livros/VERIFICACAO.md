# Verificação de uploads — 2026-11-06

Base: `5945975`, alterações locais em `codex/categories-crud`.

## Evidências executadas

- Antes da implementação, 6 dos novos testes falharam porque os endpoints não
  existiam (404); os CRUDs anteriores continuaram passando.
- Verificação final: **54 testes aprovados** em PostgreSQL 16.15 descartável.
  Execução local: `.orelha/books-verification/logs/1793985577067-full-*`.
  O cluster foi encerrado ao concluir, sem acessar o banco do usuário.
- Typecheck, lint e build concluídos com código de saída 0. O build inclui os
  arquivos do painel. O SWC exigiu execução fora do sandbox pelo cache nativo.
- Testes de upload cobrem autorização, PDF/EPUB, capa pública com Content-Type,
  arquivos ausentes/falsificados, limites individuais, substituição e limpeza,
  formato gerenciado pelo arquivo, requisitos de publicação, remoção, exclusão
  lógica e rollback de upload novo quando a auditoria falha.
- O teste do cliente verifica que FormData é enviado intacto, sem Content-Type
  manual, enquanto requisições JSON continuam com sua serialização normal.
- A fixture antiga de despublicação foi ajustada: o PATCH pode mudar status e
  limpar vínculos, mas não alterar o formato de um e-book existente. Remover o
  e-book passa pelo endpoint próprio, que mantém formato/caminho consistentes.
- Revisão independente por leitura não identificou defeitos concretos.
- Nenhum pacote ou migration adicionado; `database/schema.ts` permaneceu igual.
  A alteração preexistente em `.env.example` foi preservada e não faz parte do escopo.

## Limites

Não houve automação visual dos novos cliques no navegador. Os contratos HTTP,
multipart cliente e lógica foram verificados; o roteiro manual está em
`docs/07-upload-livros.md`. O painel mantém os mesmos estilos da etapa anterior.
Concorrência real entre uploads, falha de limpeza pós-commit e limite multipart
agregado não foram reproduzidos em testes. Há locks e chaves únicas; a falha de
limpeza é registrada no log e pode deixar um arquivo órfão.

A validação de assinatura não comprova que um PDF/EPUB inteiro seja válido para
leitura e não substitui inspeção de malware. Nenhum arquivo é executado ou extraído.
Capas são públicas. E-books ficam em disco privado sem rota/URL pública; downloads
do leitor e licenças não integram esta entrega. Exclusão lógica preserva arquivos.

O Graphify é uma revisão estática de relações. Chamadas fetch dinâmicas, rotas do
Drive e conexões em tempo de execução podem não aparecer como ligações completas.
Os testes e o diff complementam o grafo.
