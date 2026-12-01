# Review Graphify — validacao-cadastro-e-leitura

**Base:** `98c42fdee916dca95392a44161f3d4c031a3fc1a`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-12-01T18:44:07Z`  
**Grafo-base:** `docs/orelha/reviews/expo-transicao-das-capas/graph.json`  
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
- Grafo base: **2014 nós** e **5329 relações**.
- Grafo atual: **2026 nós** e **5362 relações**.
- Delta Graphify: **16 new nodes, 48 new edges, 4 nodes removed, 15 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/app/controllers/annotations_controller.ts`
- **modificado:** `apps/backend/app/models/annotation.ts`
- **modificado:** `apps/backend/app/services/annotation_service.ts`
- **modificado:** `apps/backend/app/services/reading_progress_service.ts`
- **adicionado:** `apps/backend/app/services/reading_time.ts`
- **modificado:** `apps/backend/app/validators/annotation.ts`
- **modificado:** `apps/backend/app/validators/reading_progress.ts`
- **adicionado:** `apps/backend/app/validators/reading_time.ts`
- **modificado:** `apps/backend/app/validators/user.ts`
- **modificado:** `apps/backend/app/validators/user_management.ts`
- **adicionado:** `apps/backend/database/migrations/1796083200000_require_names_and_normalize_email.ts`
- **modificado:** `apps/backend/database/schema.ts`
- **modificado:** `apps/backend/public/leitor/app.js`
- **modificado:** `apps/backend/start/limiter.ts`
- **modificado:** `apps/web/src/components/reader.tsx`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
