# Review Graphify — contrato-erros-api

**Base:** `cd71cc52a8e2404993953fb9fa2b18ceadd99de7`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-24T18:32:06Z`  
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

- Arquivos alterados neste escopo: **11**.
- Grafo base: **1470 nós** e **3656 relações**.
- Grafo atual: **1486 nós** e **3697 relações**.
- Delta Graphify: **17 new nodes, 49 new edges, 1 node removed, 8 edges removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/app/controllers/library_controller.ts`
- **modificado:** `apps/backend/app/controllers/user_avatars_controller.ts`
- **adicionado:** `apps/backend/app/exceptions/api_error.ts`
- **modificado:** `apps/backend/app/exceptions/handler.ts`
- **adicionado:** `apps/backend/tests/functional/api_errors.spec.ts`
- **modificado:** `apps/backend/tests/functional/commerce.spec.ts`
- **modificado:** `apps/backend/tests/functional/users.spec.ts`
- **modificado:** `apps/backend/tests/unit/backend_integrity.spec.ts`
- **modificado:** `docs/16-fechamento-painel.md`
- **adicionado:** `docs/19-rotas-api.md`
- **modificado:** `README.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
