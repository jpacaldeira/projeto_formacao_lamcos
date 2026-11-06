# Review Graphify — painel

**Base:** `3d70d78d2e3f3b748175aece67d9877bc287b005`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-06T16:41:33Z`  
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
- Grafo base: **471 nós** e **792 relações**.
- Grafo atual: **504 nós** e **861 relações**.
- Delta Graphify: **33 new nodes, 69 new edges**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/.adonisjs/client/registry/index.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/schema.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/tree.d.ts`
- **modificado:** `apps/backend/.adonisjs/server/controllers.ts`
- **modificado:** `apps/backend/.adonisjs/server/routes.d.ts`
- **modificado:** `apps/backend/adonisrc.ts`
- **adicionado:** `apps/backend/app/controllers/panel_controller.ts`
- **modificado:** `apps/backend/app/transformers/book_transformer.ts`
- **modificado:** `apps/backend/database/schema.ts`
- **modificado:** `apps/backend/database/schema_rules.ts`
- **adicionado:** `apps/backend/public/painel/app.js`
- **adicionado:** `apps/backend/public/painel/index.html`
- **adicionado:** `apps/backend/public/painel/styles.css`
- **modificado:** `apps/backend/start/routes.ts`
- **modificado:** `apps/backend/tests/functional/books.spec.ts`
- **adicionado:** `apps/backend/tests/functional/panel.spec.ts`
- **adicionado:** `apps/backend/tests/unit/panel_session.spec.ts`
- **modificado:** `docs/05-crud-livros.md`
- **adicionado:** `docs/06-painel-catalogo.md`
- **modificado:** `docs/orelha/README.md`
- **modificado:** `README.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
