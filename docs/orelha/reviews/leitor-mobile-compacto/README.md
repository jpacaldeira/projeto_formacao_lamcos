# Review Graphify — leitor-mobile-compacto

**Base:** `d64372afa84ad42025bbe3f627e02b84ee929d1c`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-26T02:49:57Z`  
**Grafo-base:** `docs/orelha/reviews/pequenas-alteracoes/graph.json`  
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

- Arquivos alterados neste escopo: **7**.
- Grafo base: **1528 nós** e **3859 relações**.
- Grafo atual: **1532 nós** e **3869 relações**.
- Delta Graphify: **5 new nodes, 12 new edges, 1 node removed, 2 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/web/src/app/globals.css`
- **modificado:** `apps/web/src/app/restored-reading.css`
- **modificado:** `apps/web/src/components/local-document.tsx`
- **modificado:** `apps/web/src/components/reader.tsx`
- **modificado:** `apps/web/src/components/store-provider.tsx`
- **modificado:** `apps/web/src/lib/demo-state.ts`
- **modificado:** `apps/web/tests/api-integration.spec.ts`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
