# Review Graphify — expo-acabamento-visual

**Base:** `c6a7ce7a6f078957f1730c36986d2bddabe95ccb`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-12-01T16:29:45Z`  
**Grafo-base:** `docs/orelha/reviews/leitor-barra-progresso-paginas/graph.json`  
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
- Grafo base: **1993 nós** e **5242 relações**.
- Grafo atual: **2010 nós** e **5315 relações**.
- Delta Graphify: **20 new nodes, 91 new edges, 3 nodes removed, 18 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/app/services/library_service.ts`
- **modificado:** `apps/backend/public/leitor/mobile.css`
- **modificado:** `apps/backend/public/leitor/mobile.js`
- **modificado:** `apps/mobile/src/app/_layout.tsx`
- **modificado:** `apps/mobile/src/app/biblioteca.tsx`
- **modificado:** `apps/mobile/src/app/carrinho.tsx`
- **modificado:** `apps/mobile/src/app/index.tsx`
- **modificado:** `apps/mobile/src/app/livros/[id].tsx`
- **modificado:** `apps/mobile/src/lib/reader.ts`
- **modificado:** `apps/mobile/src/ui/book-cover.tsx`
- **adicionado:** `apps/mobile/src/ui/catalog-shelves.tsx`
- **adicionado:** `apps/mobile/src/ui/motion.tsx`
- **modificado:** `apps/mobile/src/ui/profile.tsx`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
