# Review Graphify — leitor-licencas

**Base:** `4db98ffe3f2e436317dd02df30e0fc0278aa5268`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-26T18:24:12Z`  
**Grafo-base:** `docs/orelha/reviews/leitor-configuracoes-metadados/graph.json`  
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

- Arquivos alterados neste escopo: **20**.
- Grafo base: **1672 nós** e **4146 relações**.
- Grafo atual: **1678 nós** e **4178 relações**.
- Delta Graphify: **6 new nodes, 33 new edges, 1 edge removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/app/controllers/books_controller.ts`
- **modificado:** `apps/backend/app/controllers/licenses_controller.ts`
- **modificado:** `apps/backend/app/controllers/orders_controller.ts`
- **modificado:** `apps/backend/app/services/book_service.ts`
- **adicionado:** `apps/backend/app/services/commerce_references.ts`
- **modificado:** `apps/backend/app/transformers/license_transformer.ts`
- **modificado:** `apps/backend/app/transformers/order_transformer.ts`
- **modificado:** `apps/backend/tests/functional/commerce.spec.ts`
- **modificado:** `apps/web/src/app/restored-reading.css`
- **modificado:** `apps/web/src/components/admin/admin-activity.tsx`
- **modificado:** `apps/web/src/components/admin/admin-panel.tsx`
- **modificado:** `apps/web/src/components/admin/admin-people.tsx`
- **modificado:** `apps/web/src/components/admin/admin-records.tsx`
- **modificado:** `apps/web/src/components/admin/admin.module.css`
- **modificado:** `apps/web/src/components/local-document.tsx`
- **modificado:** `apps/web/src/components/reader.tsx`
- **modificado:** `apps/web/tests/api-integration.spec.ts`
- **modificado:** `apps/web/tests/local-reader.spec.ts`
- **modificado:** `docs/05-crud-livros.md`
- **modificado:** `docs/08-pedidos-licencas-biblioteca.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
