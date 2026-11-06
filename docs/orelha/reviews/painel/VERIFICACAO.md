# Verificação do painel — 2026-11-06

Base: `3d70d78`. Alterações locais na branch `codex/categories-crud`.

## Evidências

- `npm run typecheck`: passou, sem erros TypeScript.
- `npm run lint`: passou, sem erros ESLint.
- `npm run build`: passou; os três arquivos de `public/painel` foram incluídos
  em `build/public/painel` pela configuração de metafiles.
- Suíte completa: **44 testes aprovados** em PostgreSQL 16.15 descartável,
  incluindo os CRUDs existentes, duas verificações HTTP do painel e uma
  regressão de sessão no JavaScript cliente. A verificação complementar rejeita
  status/formato inválidos na API e status/formato/perfil inválidos no banco.
- A regressão reproduziu primeiro a falha: uma resposta 401 antiga apagava
  um token novo. Após a correção, o token usado no envio é comparado ao token
  atual antes de encerrar a sessão. O logout também respeita o token original.
- O teste HTTP verificou os tipos HTML/JavaScript/CSS das três respostas,
  entrega sem token, proteção 401 dos três CRUDs e resposta original de `/`.
- Revisão independente de código encontrou a condição de concorrência acima;
  os contratos de login, paginação, dados, vínculos e escaping foram conferidos.
- Nenhuma dependência adicionada à aplicação. Nenhum `.env` do usuário alterado.
- `database/schema.ts` regenerado com regras persistentes para status/formato de
  livros; a comparação do conteúdo confirmou equivalência com o schema enviado
  pelo usuário. A regra de perfil já existia. O `BookResource` deriva esses tipos
  do model, preservando a restrição na representação de resposta da API.

Os logs de execução estão localmente em `.orelha/books-verification/logs`, sob
o prefixo `1793983126378-full`. O PostgreSQL foi encerrado ao concluir.
O build precisou rodar fora do sandbox devido à permissão do cache nativo SWC
no Windows; nenhum ajuste de dependências ou permissões do projeto foi feito.

## Limites

A conferência visual no navegador não foi concluída: a ferramenta não conseguiu
anexar sua webview e encerrou o uso do navegador nativo porque não conseguiu
identificar a URL com segurança. Não se afirma que os cliques/formulários tenham
sido exercitados de ponta a ponta no navegador. Há cobertura HTTP, revisão dos
contratos e teste da concorrência de sessão; o guia `docs/06-painel-catalogo.md`
descreve como abrir e experimentar no Codespace.

`audit_logs.action` continua como texto livre no schema/banco, embora o serviço
aceite apenas `create`, `update` e `delete`. É uma oportunidade de reforço
semelhante, informada ao usuário; não foi adicionada uma nova restrição de banco
nesta etapa. Campos `DECIMAL` representados como `string` no schema são o
mapeamento esperado do PostgreSQL, e não enums ausentes.

O Graphify representa dependências e chamadas detectáveis estaticamente.
O `fetch` dinâmico do navegador pode não aparecer ligado às rotas de negócio;
confira também o diff e os testes. Arquivos de HTML/CSS podem aparecer apenas
como nós de arquivo. O relatório não substitui a verificação de interface.
