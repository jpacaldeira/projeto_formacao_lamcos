# Review Graphify — expo-visual-leitor

**Base:** `2ac928413a5aa96a9f31aae980bff74ed1f75331`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-30T16:26:36Z`  
**Grafo-base:** `docs/orelha/reviews/expo-marcacoes-android/graph.json`  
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

- Arquivos alterados neste escopo: **10**.
- Grafo base: **1903 nós** e **4910 relações**.
- Grafo atual: **1936 nós** e **4979 relações**.
- Delta Graphify: **33 new nodes, 69 new edges**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/public/leitor/mobile.css`
- **modificado:** `apps/backend/public/leitor/mobile.html`
- **modificado:** `apps/backend/public/leitor/mobile.js`
- **modificado:** `apps/backend/public/leitor/reader-engine.js`
- **modificado:** `apps/mobile/src/app/biblioteca.tsx`
- **modificado:** `apps/mobile/src/app/index.tsx`
- **modificado:** `apps/mobile/src/app/leitura/[id].tsx`
- **modificado:** `apps/mobile/src/lib/reader.ts`
- **modificado:** `apps/mobile/src/ui/reader-surface.tsx`
- **modificado:** `apps/mobile/src/ui/reader-surface.web.tsx`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
