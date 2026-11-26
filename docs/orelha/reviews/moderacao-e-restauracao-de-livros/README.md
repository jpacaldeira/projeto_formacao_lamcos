# Review Graphify — moderacao-e-restauracao-de-livros

**Base:** `4db98ffe3f2e436317dd02df30e0fc0278aa5268`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-26T18:43:06Z`  
**Grafo-base:** `docs/orelha/reviews/leitor-licencas/graph.json`  
**Graphify:** `0.9.102` · **Python:** `3.12.10`

## Abrir a revisão

- [Relatório visual integrado](review.html)
- [Mapa do grafo](graph.html)
- [Fluxo de chamadas](callflow.html)
- [Áreas usadas no fluxo](sections.json)
- [Delta estrutural do Graphify](delta.json)
- [Diff completo do Git](changes.diff)
- [Grafo atual em JSON](graph.json)
- [Versões do ambiente e dependências resolvidas](environment.txt)

## Resumo

- Arquivos alterados neste escopo: **27**.
- Grafo base: **1678 nós** e **4178 relações**.
- Grafo atual: **1695 nós** e **4220 relações**.
- Delta Graphify: **17 new nodes, 48 new edges, 6 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/.adonisjs/client/registry/index.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/schema.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/tree.d.ts`
- **modificado:** `apps/backend/.adonisjs/server/routes.d.ts`
- **modificado:** `apps/backend/app/controllers/books_controller.ts`
- **modificado:** `apps/backend/app/controllers/library_controller.ts`
- **modificado:** `apps/backend/app/services/book_service.ts`
- **modificado:** `apps/backend/app/services/library_service.ts`
- **modificado:** `apps/backend/app/transformers/book_transformer.ts`
- **modificado:** `apps/backend/app/validators/book.ts`
- **adicionado:** `apps/backend/database/migrations/1795132800000_add_book_access_block.ts`
- **modificado:** `apps/backend/database/schema.ts`
- **modificado:** `apps/backend/start/routes.ts`
- **modificado:** `apps/backend/tests/functional/commerce.spec.ts`
- **modificado:** `apps/web/src/app/api/backend/[...path]/route.ts`
- **modificado:** `apps/web/src/components/admin/admin-book-editor.tsx`
- **modificado:** `apps/web/src/components/admin/admin-books.tsx`
- **modificado:** `apps/web/src/components/admin/admin-panel.tsx`
- **modificado:** `apps/web/src/components/admin/admin-records.tsx`
- **modificado:** `apps/web/src/components/library.tsx`
- **modificado:** `apps/web/src/components/reader.tsx`
- **modificado:** `apps/web/src/components/store-provider.tsx`
- **modificado:** `apps/web/src/lib/api-data.ts`
- **modificado:** `apps/web/src/lib/books.ts`
- **modificado:** `apps/web/tests/api-integration.spec.ts`
- **modificado:** `docs/05-crud-livros.md`
- **modificado:** `docs/08-pedidos-licencas-biblioteca.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
