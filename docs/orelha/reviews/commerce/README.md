# Review Graphify — commerce

**Base:** `788c20a84e7efeafc9e22dce65a25be8f400a6a6`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-06T18:49:15Z`  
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

- Arquivos alterados neste escopo: **31**.
- Grafo base: **536 nós** e **959 relações**.
- Grafo atual: **637 nós** e **1277 relações**.
- Delta Graphify: **101 new nodes, 318 new edges**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/.adonisjs/client/data.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/index.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/schema.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/tree.d.ts`
- **modificado:** `apps/backend/.adonisjs/server/controllers.ts`
- **modificado:** `apps/backend/.adonisjs/server/routes.d.ts`
- **adicionado:** `apps/backend/app/controllers/catalog_controller.ts`
- **adicionado:** `apps/backend/app/controllers/library_controller.ts`
- **adicionado:** `apps/backend/app/controllers/licenses_controller.ts`
- **adicionado:** `apps/backend/app/controllers/orders_controller.ts`
- **adicionado:** `apps/backend/app/exceptions/commerce_error.ts`
- **adicionado:** `apps/backend/app/middleware/role_middleware.ts`
- **adicionado:** `apps/backend/app/models/license.ts`
- **adicionado:** `apps/backend/app/models/order.ts`
- **adicionado:** `apps/backend/app/models/order_item.ts`
- **adicionado:** `apps/backend/app/services/commerce_service.ts`
- **adicionado:** `apps/backend/app/services/library_service.ts`
- **adicionado:** `apps/backend/app/transformers/license_transformer.ts`
- **adicionado:** `apps/backend/app/transformers/order_transformer.ts`
- **adicionado:** `apps/backend/app/validators/commerce.ts`
- **adicionado:** `apps/backend/commerce.http`
- **adicionado:** `apps/backend/database/migrations/1794070800000_create_orders_and_licenses_tables.ts`
- **modificado:** `apps/backend/database/schema.ts`
- **modificado:** `apps/backend/database/schema_rules.ts`
- **modificado:** `apps/backend/start/kernel.ts`
- **modificado:** `apps/backend/start/routes.ts`
- **adicionado:** `apps/backend/tests/functional/commerce.spec.ts`
- **modificado:** `docs/07-upload-livros.md`
- **adicionado:** `docs/08-pedidos-licencas-biblioteca.md`
- **modificado:** `docs/orelha/README.md`
- **modificado:** `README.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
