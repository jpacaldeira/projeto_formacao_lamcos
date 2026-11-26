# Review Graphify — pequenas-alteracoes

**Base:** `4453a13c8b93906f68dfc1492332031347953a57`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-26T02:18:28Z`  
**Grafo-base:** `docs/orelha/reviews/repaginacao-e-espacamento/graph.json`  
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
- Grafo base: **1515 nós** e **3803 relações**.
- Grafo atual: **1528 nós** e **3859 relações**.
- Delta Graphify: **16 new nodes, 70 new edges, 3 nodes removed, 14 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/.adonisjs/server/routes.d.ts`
- **modificado:** `apps/backend/app/controllers/book_media_controller.ts`
- **modificado:** `apps/backend/app/controllers/catalog_controller.ts`
- **modificado:** `apps/backend/app/services/book_service.ts`
- **modificado:** `apps/backend/start/limiter.ts`
- **modificado:** `apps/backend/start/routes.ts`
- **modificado:** `apps/backend/tests/functional/api_errors.spec.ts`
- **modificado:** `apps/backend/tests/functional/commerce.spec.ts`
- **modificado:** `apps/web/src/app/api/backend/[...path]/route.ts`
- **modificado:** `apps/web/src/components/catalog-results.tsx`
- **modificado:** `apps/web/src/components/catalog.tsx`
- **modificado:** `apps/web/src/components/site-header.tsx`
- **modificado:** `apps/web/src/components/store-provider.tsx`
- **modificado:** `apps/web/src/components/storefront.tsx`
- **modificado:** `apps/web/src/lib/api-client.ts`
- **modificado:** `apps/web/src/lib/api-data.ts`
- **modificado:** `apps/web/src/lib/books.ts`
- **modificado:** `apps/web/src/lib/search.ts`
- **modificado:** `apps/web/tests/api-integration.spec.ts`
- **modificado:** `README.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
