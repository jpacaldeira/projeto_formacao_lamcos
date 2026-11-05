# Review Graphify — autores

**Base:** `8cec0664f9544b730a8366eb8ddba0d98c4247cb`  
**Alvo:** `56839d3d8c74`  
**Gerado:** `2026-11-04T23:59:20Z`  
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
- Grafo base: **295 nós** e **398 relações**.
- Grafo atual: **342 nós** e **513 relações**.
- Delta Graphify: **47 new nodes, 115 new edges**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/.adonisjs/client/data.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/manifest.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/index.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/schema.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/tree.d.ts`
- **modificado:** `apps/backend/.adonisjs/server/controllers.ts`
- **modificado:** `apps/backend/.adonisjs/server/routes.d.ts`
- **modificado:** `apps/backend/.gitignore`
- **modificado:** `apps/backend/adonisrc.ts`
- **modificado:** `apps/backend/app/controllers/access_tokens_controller.ts`
- **modificado:** `apps/backend/app/controllers/authors_controller.ts`
- **modificado:** `apps/backend/app/exceptions/handler.ts`
- **modificado:** `apps/backend/app/middleware/auth_middleware.ts`
- **adicionado:** `apps/backend/app/middleware/catalog_middleware.ts`
- **modificado:** `apps/backend/app/models/author.ts`
- **adicionado:** `apps/backend/app/services/audit_service.ts`
- **adicionado:** `apps/backend/app/services/author_service.ts`
- **adicionado:** `apps/backend/app/transformers/author_transformer.ts`
- **modificado:** `apps/backend/app/transformers/user_transformer.ts`
- **modificado:** `apps/backend/app/validators/author.ts`
- **adicionado:** `apps/backend/authors.http`
- **adicionado:** `apps/backend/config/drive.ts`
- **adicionado:** `apps/backend/database/migrations/1793819962053_alter_users_table.ts`
- **adicionado:** `apps/backend/database/migrations/1793819980662_create_audit_logs_table.ts`
- **modificado:** `apps/backend/database/schema.ts`
- **modificado:** `apps/backend/database/schema_rules.ts`
- **adicionado:** `apps/backend/database/seeders/development_users_seeder.ts`
- **modificado:** `apps/backend/package-lock.json`
- **modificado:** `apps/backend/package.json`
- **modificado:** `apps/backend/start/kernel.ts`
- **modificado:** `apps/backend/start/routes.ts`
- **modificado:** `apps/backend/tests/bootstrap.ts`
- **adicionado:** `apps/backend/tests/functional/authors.spec.ts`
- **adicionado:** `docs/04-crud-autores.md`
- **modificado:** `README.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Graphify não extraiu símbolos de `apps/backend/start/routes.ts`. Confira o registro HTTP no diff e no código-fonte.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
