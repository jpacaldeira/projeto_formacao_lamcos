# Review Graphify — anotacoes

**Base:** `65afd9099e06627bdb7c43c9d97be59d0ed62d80`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-09T17:28:18Z`  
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

- Arquivos alterados neste escopo: **21**.
- Grafo base: **667 nós** e **1359 relações**.
- Grafo atual: **715 nós** e **1483 relações**.
- Delta Graphify: **48 new nodes, 124 new edges**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/.adonisjs/client/data.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/index.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/schema.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/tree.d.ts`
- **modificado:** `apps/backend/.adonisjs/server/controllers.ts`
- **modificado:** `apps/backend/.adonisjs/server/routes.d.ts`
- **adicionado:** `apps/backend/annotations.http`
- **adicionado:** `apps/backend/app/controllers/annotations_controller.ts`
- **adicionado:** `apps/backend/app/models/annotation.ts`
- **adicionado:** `apps/backend/app/services/annotation_service.ts`
- **adicionado:** `apps/backend/app/transformers/annotation_transformer.ts`
- **adicionado:** `apps/backend/app/validators/annotation.ts`
- **adicionado:** `apps/backend/database/migrations/1794250800000_create_annotations_table.ts`
- **modificado:** `apps/backend/database/schema.ts`
- **modificado:** `apps/backend/database/schema_rules.ts`
- **modificado:** `apps/backend/start/routes.ts`
- **adicionado:** `apps/backend/tests/functional/annotations.spec.ts`
- **modificado:** `docs/08-pedidos-licencas-biblioteca.md`
- **adicionado:** `docs/10-anotacoes.md`
- **modificado:** `docs/orelha/README.md`
- **modificado:** `README.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
