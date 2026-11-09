# Review Graphify — interface-leitor

**Base:** `e0659ce169e1de98f2e67bb1c5ce1141a2c92c47`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-09T18:18:14Z`  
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
- Grafo base: **770 nós** e **1626 relações**.
- Grafo atual: **802 nós** e **1706 relações**.
- Delta Graphify: **32 new nodes, 80 new edges**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/.adonisjs/client/registry/index.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/schema.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/tree.d.ts`
- **modificado:** `apps/backend/.adonisjs/server/controllers.ts`
- **modificado:** `apps/backend/.adonisjs/server/routes.d.ts`
- **adicionado:** `apps/backend/app/controllers/reader_panel_controller.ts`
- **adicionado:** `apps/backend/public/leitor/app.js`
- **adicionado:** `apps/backend/public/leitor/index.html`
- **adicionado:** `apps/backend/public/leitor/styles.css`
- **modificado:** `apps/backend/start/routes.ts`
- **adicionado:** `apps/backend/tests/functional/reader_panel.spec.ts`
- **adicionado:** `apps/backend/tests/unit/reader_panel.spec.ts`
- **adicionado:** `docs/12-interface-leitor.md`
- **modificado:** `docs/orelha/README.md`
- **modificado:** `README.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
