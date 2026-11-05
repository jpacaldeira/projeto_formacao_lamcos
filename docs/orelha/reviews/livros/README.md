# Review Graphify — livros

**Base:** `78577b0e399a2dd74a60b3271a5d5b7084ccac21`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-05T19:42:54Z`  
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

- Arquivos alterados neste escopo: **20**.
- Grafo base: **402 nós** e **627 relações**.
- Grafo atual: **471 nós** e **792 relações**.
- Delta Graphify: **69 new nodes, 165 new edges**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/.adonisjs/client/data.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/index.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/schema.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/tree.d.ts`
- **modificado:** `apps/backend/.adonisjs/server/controllers.ts`
- **modificado:** `apps/backend/.adonisjs/server/routes.d.ts`
- **adicionado:** `apps/backend/app/controllers/books_controller.ts`
- **adicionado:** `apps/backend/app/models/book.ts`
- **adicionado:** `apps/backend/app/services/book_service.ts`
- **modificado:** `apps/backend/app/services/category_service.ts`
- **adicionado:** `apps/backend/app/transformers/book_transformer.ts`
- **adicionado:** `apps/backend/app/validators/book.ts`
- **adicionado:** `apps/backend/books.http`
- **adicionado:** `apps/backend/database/migrations/1793984400000_create_books_and_pivots_tables.ts`
- **modificado:** `apps/backend/database/schema.ts`
- **modificado:** `apps/backend/start/routes.ts`
- **adicionado:** `apps/backend/tests/functional/books.spec.ts`
- **adicionado:** `docs/05-crud-livros.md`
- **modificado:** `docs/orelha/README.md`
- **modificado:** `README.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Graphify não extraiu símbolos de `apps/backend/start/routes.ts`. Confira o registro HTTP no diff e no código-fonte.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
