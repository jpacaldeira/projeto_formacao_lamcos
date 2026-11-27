# Review Graphify — retorno-leque-e-metadados

**Base:** `0e870d58ddcf2dc1ea96221f394bcf1e65a3b849`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-26T19:17:18Z`  
**Grafo-base:** `docs/orelha/reviews/previa-livros-desktop/graph.json`  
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

- Arquivos alterados neste escopo: **11**.
- Grafo base: **1698 nós** e **4228 relações**.
- Grafo atual: **1701 nós** e **4243 relações**.
- Delta Graphify: **4 new nodes, 17 new edges, 1 node removed, 2 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/app/controllers/book_media_controller.ts`
- **modificado:** `apps/backend/app/controllers/catalog_controller.ts`
- **modificado:** `apps/backend/app/services/author_service.ts`
- **adicionado:** `apps/backend/app/services/catalog_text.ts`
- **modificado:** `apps/backend/app/services/ebook_metadata.ts`
- **modificado:** `apps/backend/tests/functional/book_media.spec.ts`
- **modificado:** `apps/web/src/app/restored-storefront.css`
- **modificado:** `apps/web/src/components/admin/admin-book-editor.tsx`
- **modificado:** `apps/web/src/components/home-intro.tsx`
- **modificado:** `apps/web/tests/api-integration.spec.ts`
- **modificado:** `docs/05-crud-livros.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
