# Review Graphify — leitura-retomada

**Base:** `830af142a854fd8f11e8f07d8a5db042e1da2512`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-10T17:18:27Z`  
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

- Arquivos alterados neste escopo: **35**.
- Grafo base: **826 nós** e **1762 relações**.
- Grafo atual: **846 nós** e **1818 relações**.
- Delta Graphify: **22 new nodes, 71 new edges, 2 nodes removed, 15 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/.adonisjs/client/registry/index.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/schema.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/tree.d.ts`
- **modificado:** `apps/backend/.adonisjs/server/routes.d.ts`
- **modificado:** `apps/backend/app/controllers/library_controller.ts`
- **modificado:** `apps/backend/app/controllers/reader_panel_controller.ts`
- **modificado:** `apps/backend/app/services/library_service.ts`
- **modificado:** `apps/backend/app/services/reading_progress_service.ts`
- **modificado:** `apps/backend/app/validators/reading_progress.ts`
- **modificado:** `apps/backend/public/leitor/app.js`
- **modificado:** `apps/backend/public/leitor/epub-reader.js`
- **modificado:** `apps/backend/public/leitor/index.html`
- **adicionado:** `apps/backend/public/leitor/reader-engine.js`
- **modificado:** `apps/backend/public/leitor/styles.css`
- **adicionado:** `apps/backend/public/leitor/vendor/reader-libraries.json`
- **modificado:** `apps/backend/public/leitor/vendor/README.md`
- **modificado:** `apps/backend/start/routes.ts`
- **modificado:** `apps/backend/tests/bootstrap.ts`
- **modificado:** `apps/backend/tests/functional/annotations.spec.ts`
- **modificado:** `apps/backend/tests/functional/authors.spec.ts`
- **modificado:** `apps/backend/tests/functional/book_media.spec.ts`
- **modificado:** `apps/backend/tests/functional/books.spec.ts`
- **modificado:** `apps/backend/tests/functional/commerce.spec.ts`
- **modificado:** `apps/backend/tests/functional/reader_panel.spec.ts`
- **modificado:** `apps/backend/tests/functional/reading_progress.spec.ts`
- **modificado:** `apps/backend/tests/functional/reviews.spec.ts`
- **adicionado:** `apps/backend/tests/helpers/database.ts`
- **adicionado:** `apps/backend/tests/unit/reader_engine.spec.ts`
- **modificado:** `apps/backend/tests/unit/reader_panel.spec.ts`
- **modificado:** `docs/09-progresso-leitura.md`
- **modificado:** `docs/12-interface-leitor.md`
- **modificado:** `docs/13-moderacao-leitura.md`
- **adicionado:** `docs/14-leitura-retomada.md`
- **modificado:** `docs/orelha/README.md`
- **modificado:** `README.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
