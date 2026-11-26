# Review Graphify — catalogo-carregamento-seed

**Base:** `5abfbc217e2a2ed70861e9b2ee113855a0339527`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-19T00:47:17Z`  
**Grafo-base:** `docs/orelha/reviews/login-proxy-web/graph.json`  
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

- Arquivos alterados neste escopo: **35**.
- Grafo base: **1273 nós** e **2972 relações**.
- Grafo atual: **1281 nós** e **3001 relações**.
- Delta Graphify: **8 new nodes, 29 new edges**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/app/controllers/library_controller.ts`
- **modificado:** `apps/backend/app/validators/commerce.ts`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/books.json`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-01.epub`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-01.png`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-02.pdf`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-02.png`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-03.epub`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-03.png`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-04.pdf`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-04.png`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-05.epub`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-05.png`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-06.pdf`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-06.png`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-07.epub`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-07.png`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-08.epub`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-08.png`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-09.epub`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-09.png`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-10.epub`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-10.png`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-11.pdf`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-11.png`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-12.epub`
- **adicionado:** `apps/backend/database/fixtures/demo-catalog/orelha-demo-12.png`
- **adicionado:** `apps/backend/database/seeders/development_catalog_seeder.ts`
- **modificado:** `apps/web/src/components/account.tsx`
- **modificado:** `apps/web/src/components/catalog.tsx`
- **modificado:** `apps/web/src/components/store-provider.tsx`
- **modificado:** `apps/web/src/components/storefront.tsx`
- **modificado:** `apps/web/src/lib/api-client.ts`
- **modificado:** `apps/web/src/lib/api-data.ts`
- **modificado:** `apps/web/tests/api-integration.spec.ts`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
