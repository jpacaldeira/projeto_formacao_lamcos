# Review Graphify — catalogo-expo

**Base:** `4db98ffe3f2e436317dd02df30e0fc0278aa5268`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-26T17:23:29Z`  
**Grafo-base:** `docs/orelha/reviews/perfil-publico-compartilhado/graph.json`  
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

- Arquivos alterados neste escopo: **15**.
- Grafo base: **1541 nós** e **3903 relações**.
- Grafo atual: **1647 nós** e **4089 relações**.
- Delta Graphify: **108 new nodes, 193 new edges, 2 nodes removed, 7 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **adicionado:** `apps/mobile/.gitignore`
- **adicionado:** `apps/mobile/app.json`
- **adicionado:** `apps/mobile/assets/orelha-simbolo.svg`
- **adicionado:** `apps/mobile/metro.config.js`
- **adicionado:** `apps/mobile/package-lock.json`
- **adicionado:** `apps/mobile/package.json`
- **adicionado:** `apps/mobile/README.md`
- **adicionado:** `apps/mobile/src/app/_layout.tsx`
- **adicionado:** `apps/mobile/src/app/index.tsx`
- **adicionado:** `apps/mobile/src/app/livros/[id].tsx`
- **adicionado:** `apps/mobile/src/lib/catalog.ts`
- **adicionado:** `apps/mobile/src/ui/book-cover.tsx`
- **adicionado:** `apps/mobile/src/ui/status.tsx`
- **adicionado:** `apps/mobile/src/ui/theme.ts`
- **adicionado:** `apps/mobile/tsconfig.json`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
