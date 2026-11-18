# Review Graphify — integracao-api-web

**Base:** `bdfe5ebb08d3d5adf4069b103dfbc37eb8197543`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-18T17:12:27Z`  
**Grafo-base:** `docs/orelha/reviews/setas-logo/graph.json`  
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

- Arquivos alterados neste escopo: **40**.
- Grafo base: **1185 nós** e **2711 relações**.
- Grafo atual: **1265 nós** e **2952 relações**.
- Delta Graphify: **84 new nodes, 311 new edges, 4 nodes removed, 70 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/.adonisjs/server/controllers.ts`
- **modificado:** `apps/backend/app/controllers/catalog_controller.ts`
- **modificado:** `apps/backend/app/controllers/profile_controller.ts`
- **adicionado:** `apps/backend/app/controllers/readers_controller.ts`
- **modificado:** `apps/backend/app/controllers/user_avatars_controller.ts`
- **modificado:** `apps/backend/app/models/order.ts`
- **modificado:** `apps/backend/app/models/user.ts`
- **modificado:** `apps/backend/app/services/book_service.ts`
- **modificado:** `apps/backend/app/services/commerce_service.ts`
- **modificado:** `apps/backend/app/services/user_service.ts`
- **modificado:** `apps/backend/app/transformers/book_transformer.ts`
- **modificado:** `apps/backend/app/transformers/order_transformer.ts`
- **modificado:** `apps/backend/app/transformers/user_transformer.ts`
- **modificado:** `apps/backend/app/validators/commerce.ts`
- **modificado:** `apps/backend/app/validators/user_management.ts`
- **adicionado:** `apps/backend/database/migrations/1795046400000_add_public_profiles_and_payment_installments.ts`
- **modificado:** `apps/backend/start/routes.ts`
- **adicionado:** `apps/backend/tests/functional/web_contracts.spec.ts`
- **adicionado:** `apps/backend/tests/unit/web_contracts.spec.ts`
- **modificado:** `apps/web/src/app/[[...route]]/page.tsx`
- **adicionado:** `apps/web/src/app/api/backend/[...path]/route.ts`
- **modificado:** `apps/web/src/components/account.tsx`
- **modificado:** `apps/web/src/components/book-cover.tsx`
- **modificado:** `apps/web/src/components/catalog.tsx`
- **modificado:** `apps/web/src/components/commerce.tsx`
- **modificado:** `apps/web/src/components/home-intro.tsx`
- **modificado:** `apps/web/src/components/library.tsx`
- **modificado:** `apps/web/src/components/local-document.tsx`
- **adicionado:** `apps/web/src/components/public-profile.tsx`
- **modificado:** `apps/web/src/components/reader.tsx`
- **modificado:** `apps/web/src/components/site-header.tsx`
- **modificado:** `apps/web/src/components/store-provider.tsx`
- **modificado:** `apps/web/src/components/storefront.tsx`
- **adicionado:** `apps/web/src/lib/api-client.ts`
- **adicionado:** `apps/web/src/lib/api-data.ts`
- **modificado:** `apps/web/src/lib/books.ts`
- **modificado:** `apps/web/src/lib/demo-state.ts`
- **modificado:** `apps/web/src/lib/search.ts`
- **adicionado:** `apps/web/tests/api-integration.spec.ts`
- **modificado:** `apps/web/tests/local-reader.spec.ts`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
