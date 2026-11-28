# Review Graphify — expo-login-e-biblioteca

**Base:** `4c91278515b90c685f97e23e8f414dc8db681942`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-28T04:13:50Z`  
**Grafo-base:** `docs/orelha/reviews/sobreposicao-do-leque-mobile/graph.json`  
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

- Arquivos alterados neste escopo: **13**.
- Grafo base: **1711 nós** e **4263 relações**.
- Grafo atual: **1748 nós** e **4386 relações**.
- Delta Graphify: **41 new nodes, 132 new edges, 4 nodes removed, 9 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/mobile/metro.config.js`
- **modificado:** `apps/mobile/package-lock.json`
- **modificado:** `apps/mobile/package.json`
- **modificado:** `apps/mobile/README.md`
- **modificado:** `apps/mobile/src/app/_layout.tsx`
- **adicionado:** `apps/mobile/src/app/biblioteca.tsx`
- **adicionado:** `apps/mobile/src/app/entrar.tsx`
- **modificado:** `apps/mobile/src/app/index.tsx`
- **adicionado:** `apps/mobile/src/lib/account.ts`
- **adicionado:** `apps/mobile/src/lib/api.ts`
- **modificado:** `apps/mobile/src/lib/catalog.ts`
- **adicionado:** `apps/mobile/src/lib/session.tsx`
- **modificado:** `apps/mobile/src/ui/book-cover.tsx`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
