# Review Graphify — expo-catalogo-perfil-avaliacoes

**Base:** `a7a64da3c7057249db9a55e138ce1fa9d221bffa`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-30T16:51:18Z`  
**Grafo-base:** `docs/orelha/reviews/expo-visual-leitor/graph.json`  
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

- Arquivos alterados neste escopo: **23**.
- Grafo base: **1936 nós** e **4979 relações**.
- Grafo atual: **1989 nós** e **5229 relações**.
- Delta Graphify: **53 new nodes, 251 new edges, 1 edge removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/app/controllers/catalog_controller.ts`
- **modificado:** `apps/backend/app/validators/commerce.ts`
- **modificado:** `apps/mobile/metro.config.js`
- **modificado:** `apps/mobile/package-lock.json`
- **modificado:** `apps/mobile/package.json`
- **modificado:** `apps/mobile/src/app/carrinho.tsx`
- **modificado:** `apps/mobile/src/app/conta.tsx`
- **modificado:** `apps/mobile/src/app/entrar.tsx`
- **modificado:** `apps/mobile/src/app/index.tsx`
- **adicionado:** `apps/mobile/src/app/leitores/[id].tsx`
- **modificado:** `apps/mobile/src/app/livros/[id].tsx`
- **modificado:** `apps/mobile/src/app/meus-livros/[id].tsx`
- **adicionado:** `apps/mobile/src/app/perfil.tsx`
- **modificado:** `apps/mobile/src/lib/account.ts`
- **modificado:** `apps/mobile/src/lib/api.ts`
- **modificado:** `apps/mobile/src/lib/catalog.ts`
- **adicionado:** `apps/mobile/src/lib/profile.ts`
- **adicionado:** `apps/mobile/src/lib/reviews.ts`
- **modificado:** `apps/mobile/src/lib/session.tsx`
- **adicionado:** `apps/mobile/src/ui/avatar.tsx`
- **adicionado:** `apps/mobile/src/ui/favorite-picker.tsx`
- **adicionado:** `apps/mobile/src/ui/profile.tsx`
- **adicionado:** `apps/mobile/src/ui/reviews.tsx`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
