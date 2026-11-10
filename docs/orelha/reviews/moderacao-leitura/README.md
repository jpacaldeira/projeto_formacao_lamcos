# Review Graphify — moderacao-leitura

**Base:** `e65df54cbbe2fa387c081960e2151d50182d727e`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-10T16:37:43Z`  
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

- Arquivos alterados neste escopo: **28**.
- Grafo base: **802 nós** e **1706 relações**.
- Grafo atual: **826 nós** e **1762 relações**.
- Delta Graphify: **24 new nodes, 58 new edges, 2 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `.graphifyignore`
- **modificado:** `apps/backend/.adonisjs/client/registry/index.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/schema.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/tree.d.ts`
- **modificado:** `apps/backend/.adonisjs/server/routes.d.ts`
- **modificado:** `apps/backend/.prettierignore`
- **modificado:** `apps/backend/app/controllers/reader_panel_controller.ts`
- **modificado:** `apps/backend/eslint.config.js`
- **modificado:** `apps/backend/public/leitor/app.js`
- **adicionado:** `apps/backend/public/leitor/epub-reader.js`
- **modificado:** `apps/backend/public/leitor/index.html`
- **modificado:** `apps/backend/public/leitor/styles.css`
- **adicionado:** `apps/backend/public/leitor/vendor/fflate-0.8.2.js`
- **adicionado:** `apps/backend/public/leitor/vendor/fflate-LICENSE.txt`
- **adicionado:** `apps/backend/public/leitor/vendor/README.md`
- **modificado:** `apps/backend/public/painel/app.js`
- **modificado:** `apps/backend/public/painel/index.html`
- **modificado:** `apps/backend/public/painel/styles.css`
- **modificado:** `apps/backend/start/routes.ts`
- **modificado:** `apps/backend/tests/functional/reader_panel.spec.ts`
- **adicionado:** `apps/backend/tests/unit/epub_preview.spec.ts`
- **adicionado:** `apps/backend/tests/unit/panel_moderation.spec.ts`
- **modificado:** `apps/backend/tests/unit/reader_panel.spec.ts`
- **modificado:** `docs/06-painel-catalogo.md`
- **modificado:** `docs/12-interface-leitor.md`
- **adicionado:** `docs/13-moderacao-leitura.md`
- **modificado:** `docs/orelha/README.md`
- **modificado:** `README.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
