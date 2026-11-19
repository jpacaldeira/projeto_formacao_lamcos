# Review Graphify — painel-admin-demonstracao

**Base:** `b0bd6bd24f6f5053899dbb0fd33b2357611965c8`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-19T18:46:54Z`  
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

- Arquivos alterados neste escopo: **17**.
- Grafo base: **1283 nós** e **3007 relações**.
- Grafo atual: **1341 nós** e **3190 relações**.
- Delta Graphify: **60 new nodes, 192 new edges, 2 nodes removed, 9 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **adicionado:** `apps/web/src/app/(loja)/[[...route]]/page.tsx`
- **adicionado:** `apps/web/src/app/(loja)/layout.tsx`
- **removido:** `apps/web/src/app/[[...route]]/page.tsx`
- **adicionado:** `apps/web/src/app/admin/page.tsx`
- **modificado:** `apps/web/src/app/api/backend/[...path]/route.ts`
- **modificado:** `apps/web/src/app/layout.tsx`
- **modificado:** `apps/web/src/components/account.tsx`
- **adicionado:** `apps/web/src/components/admin/admin-directory.tsx`
- **adicionado:** `apps/web/src/components/admin/admin-overview.tsx`
- **adicionado:** `apps/web/src/components/admin/admin-panel.tsx`
- **adicionado:** `apps/web/src/components/admin/admin-records.tsx`
- **adicionado:** `apps/web/src/components/admin/admin.module.css`
- **adicionado:** `apps/web/src/components/admin/demo-admin.ts`
- **modificado:** `apps/web/src/components/site-header.tsx`
- **adicionado:** `apps/web/src/lib/admin-access.ts`
- **adicionado:** `apps/web/src/lib/backend.ts`
- **adicionado:** `apps/web/src/lib/staff-session.ts`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
