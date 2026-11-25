# Review Graphify — filtros-preco-upload

**Base:** `be6531948230139c58248cdaec5b5fd3d3a06b1e`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-25T16:48:54Z`  
**Grafo-base:** `docs/orelha/reviews/media-avaliacoes-livro/graph.json`  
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

- Arquivos alterados neste escopo: **9**.
- Grafo base: **1487 nós** e **3703 relações**.
- Grafo atual: **1501 nós** e **3764 relações**.
- Delta Graphify: **14 new nodes, 66 new edges, 5 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/web/src/components/admin/admin-book-editor.tsx`
- **modificado:** `apps/web/src/components/admin/admin.module.css`
- **adicionado:** `apps/web/src/components/catalog-results.tsx`
- **modificado:** `apps/web/src/components/catalog.tsx`
- **modificado:** `apps/web/src/components/site-header.tsx`
- **modificado:** `apps/web/src/components/store-provider.tsx`
- **modificado:** `apps/web/src/lib/api-client.ts`
- **modificado:** `apps/web/src/lib/search.ts`
- **modificado:** `apps/web/tests/api-integration.spec.ts`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
