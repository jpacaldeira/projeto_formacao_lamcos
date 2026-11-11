# Review Graphify — integridade-backend

**Base:** `531bf8f98496b2d312c1387ae097252def731b92`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-11T18:31:55Z`  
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
- Grafo base: **850 nós** e **1828 relações**.
- Grafo atual: **857 nós** e **1856 relações**.
- Delta Graphify: **7 new nodes, 28 new edges**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/.adonisjs/client/registry/schema.d.ts`
- **modificado:** `apps/backend/.gitignore`
- **modificado:** `apps/backend/adonisrc.ts`
- **modificado:** `apps/backend/app/controllers/authors_controller.ts`
- **modificado:** `apps/backend/app/controllers/new_account_controller.ts`
- **modificado:** `apps/backend/app/exceptions/handler.ts`
- **modificado:** `apps/backend/app/services/author_service.ts`
- **modificado:** `apps/backend/app/validators/user.ts`
- **modificado:** `apps/backend/tests/bootstrap.ts`
- **adicionado:** `apps/backend/tests/functional/backend_integrity.spec.ts`
- **modificado:** `apps/backend/tests/helpers/database.ts`
- **adicionado:** `apps/backend/tests/unit/backend_integrity.spec.ts`
- **adicionado:** `apps/backend/tests/unit/test_database.spec.ts`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
