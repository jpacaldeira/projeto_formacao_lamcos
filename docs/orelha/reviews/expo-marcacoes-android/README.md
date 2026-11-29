# Review Graphify — expo-marcacoes-android

**Base:** `342bc08eb75da1410ada443a9475ca6aeb34614f`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-29T02:28:40Z`  
**Grafo-base:** `docs/orelha/reviews/expo-pedidos-e-conta/graph.json`  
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

- Arquivos alterados neste escopo: **32**.
- Grafo base: **1876 nós** e **4845 relações**.
- Grafo atual: **1903 nós** e **4910 relações**.
- Delta Graphify: **27 new nodes, 68 new edges, 3 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/app/controllers/reader_panel_controller.ts`
- **adicionado:** `apps/backend/public/leitor/mobile-annotations.js`
- **modificado:** `apps/backend/public/leitor/mobile.css`
- **modificado:** `apps/backend/public/leitor/mobile.html`
- **modificado:** `apps/backend/public/leitor/mobile.js`
- **modificado:** `apps/backend/public/leitor/reader-engine.js`
- **modificado:** `apps/backend/start/routes.ts`
- **modificado:** `apps/mobile/app.json`
- **adicionado:** `apps/mobile/eas.json`
- **modificado:** `apps/mobile/metro.config.js`
- **modificado:** `apps/mobile/package-lock.json`
- **modificado:** `apps/mobile/package.json`
- **modificado:** `apps/mobile/README.md`
- **modificado:** `apps/mobile/src/app/_layout.tsx`
- **modificado:** `apps/mobile/src/app/biblioteca.tsx`
- **adicionado:** `apps/mobile/src/app/carrinho.tsx`
- **adicionado:** `apps/mobile/src/app/conta.tsx`
- **modificado:** `apps/mobile/src/app/entrar.tsx`
- **modificado:** `apps/mobile/src/app/index.tsx`
- **modificado:** `apps/mobile/src/app/leitura/[id].tsx`
- **modificado:** `apps/mobile/src/app/livros/[id].tsx`
- **modificado:** `apps/mobile/src/app/meus-livros/[id].tsx`
- **adicionado:** `apps/mobile/src/app/pedidos/[id].tsx`
- **adicionado:** `apps/mobile/src/app/pedidos/index.tsx`
- **modificado:** `apps/mobile/src/lib/account.ts`
- **modificado:** `apps/mobile/src/lib/api.ts`
- **adicionado:** `apps/mobile/src/lib/cart.tsx`
- **modificado:** `apps/mobile/src/lib/catalog.ts`
- **adicionado:** `apps/mobile/src/lib/commerce.ts`
- **modificado:** `apps/mobile/src/lib/reader.ts`
- **modificado:** `apps/mobile/src/lib/session.tsx`
- **adicionado:** `apps/mobile/src/ui/checkout.ts`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
