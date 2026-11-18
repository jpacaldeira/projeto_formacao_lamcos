# Review Graphify — avatar-abertura

**Base:** `226724c1ecbe7b1449c43562a1f633263cac2cf5`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-18T17:43:17Z`  
**Grafo-base:** `docs/orelha/reviews/integracao-api-web/graph.json`  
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

- Arquivos alterados neste escopo: **16**.
- Grafo base: **1265 nós** e **2952 relações**.
- Grafo atual: **1272 nós** e **2968 relações**.
- Delta Graphify: **7 new nodes, 16 new edges**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **adicionado:** `apps/web/.impeccable/avatar-abertura/avaliacao.png`
- **adicionado:** `apps/web/.impeccable/avatar-abertura/desktop-home.png`
- **adicionado:** `apps/web/.impeccable/avatar-abertura/desktop-hover.png`
- **adicionado:** `apps/web/.impeccable/avatar-abertura/detector.json`
- **adicionado:** `apps/web/.impeccable/avatar-abertura/mobile-home.png`
- **adicionado:** `apps/web/docs/avatar-abertura.md`
- **modificado:** `apps/web/src/app/restored-storefront.css`
- **modificado:** `apps/web/src/components/catalog.tsx`
- **modificado:** `apps/web/src/components/home-intro.tsx`
- **modificado:** `apps/web/src/components/library.tsx`
- **adicionado:** `apps/web/src/components/review-avatar.tsx`
- **modificado:** `apps/web/src/components/store-provider.tsx`
- **modificado:** `apps/web/src/lib/demo-state.ts`
- **adicionado:** `apps/web/src/lib/featured-books.ts`
- **modificado:** `apps/web/tests/api-integration.spec.ts`
- **adicionado:** `apps/web/tests/featured-books.spec.ts`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
