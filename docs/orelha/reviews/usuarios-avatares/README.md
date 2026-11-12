# Review Graphify — usuarios-avatares

**Base:** `2eb5a1944614d9ab43e901594bcdcf7ddc20807f`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-11T19:35:54Z`  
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

- Arquivos alterados neste escopo: **22**.
- Grafo base: **857 nós** e **1856 relações**.
- Grafo atual: **924 nós** e **2047 relações**.
- Delta Graphify: **67 new nodes, 194 new edges, 3 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/.adonisjs/client/registry/index.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/schema.d.ts`
- **modificado:** `apps/backend/.adonisjs/client/registry/tree.d.ts`
- **modificado:** `apps/backend/.adonisjs/server/controllers.ts`
- **modificado:** `apps/backend/.adonisjs/server/routes.d.ts`
- **modificado:** `apps/backend/app/controllers/access_tokens_controller.ts`
- **modificado:** `apps/backend/app/controllers/profile_controller.ts`
- **adicionado:** `apps/backend/app/controllers/user_avatars_controller.ts`
- **adicionado:** `apps/backend/app/controllers/users_controller.ts`
- **modificado:** `apps/backend/app/exceptions/handler.ts`
- **adicionado:** `apps/backend/app/exceptions/user_error.ts`
- **modificado:** `apps/backend/app/models/user.ts`
- **adicionado:** `apps/backend/app/services/transactional_access_tokens_provider.ts`
- **adicionado:** `apps/backend/app/services/user_service.ts`
- **modificado:** `apps/backend/app/transformers/user_transformer.ts`
- **adicionado:** `apps/backend/app/validators/user_management.ts`
- **modificado:** `apps/backend/config/drive.ts`
- **adicionado:** `apps/backend/database/migrations/1794427200000_add_avatar_to_users_table.ts`
- **modificado:** `apps/backend/database/schema.ts`
- **modificado:** `apps/backend/start/routes.ts`
- **adicionado:** `apps/backend/tests/functional/users.spec.ts`
- **adicionado:** `apps/backend/users.http`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
