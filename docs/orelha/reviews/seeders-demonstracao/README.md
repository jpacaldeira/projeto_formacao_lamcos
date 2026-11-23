# Review Graphify — seeders-demonstracao

**Base:** `bd273b39886d8d2e7ce5e6e3cef415b1e5f78db7`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-23T17:20:31Z`  
**Grafo-base:** `docs/orelha/reviews/acabamento-avaliacoes/graph.json`  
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

- Arquivos alterados neste escopo: **16**.
- Grafo base: **1446 nós** e **3585 relações**.
- Grafo atual: **1456 nós** e **3626 relações**.
- Delta Graphify: **11 new nodes, 42 new edges, 1 node removed, 1 edge removed**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/backend/app/services/commerce_service.ts`
- **adicionado:** `apps/backend/database/fixtures/public-domain/books.json`
- **adicionado:** `apps/backend/database/fixtures/public-domain/orelha-dp-alienista.pdf`
- **adicionado:** `apps/backend/database/fixtures/public-domain/orelha-dp-alienista.png`
- **adicionado:** `apps/backend/database/fixtures/public-domain/orelha-dp-falencia.epub`
- **adicionado:** `apps/backend/database/fixtures/public-domain/orelha-dp-falencia.png`
- **adicionado:** `apps/backend/database/fixtures/public-domain/orelha-dp-policarpo.epub`
- **adicionado:** `apps/backend/database/fixtures/public-domain/orelha-dp-policarpo.png`
- **adicionado:** `apps/backend/database/fixtures/public-domain/orelha-dp-ursula.pdf`
- **adicionado:** `apps/backend/database/fixtures/public-domain/orelha-dp-ursula.png`
- **modificado:** `apps/backend/database/seeders/development_catalog_seeder.ts`
- **adicionado:** `apps/backend/database/seeders/development_sample_activity_seeder.ts`
- **modificado:** `apps/backend/database/seeders/development_users_seeder.ts`
- **adicionado:** `docs/16-fechamento-painel.md`
- **adicionado:** `docs/17-seeders-demonstracao.md`
- **modificado:** `README.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
