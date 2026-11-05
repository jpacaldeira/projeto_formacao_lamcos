# Review Graphify — harness

**Base:** `56839d3d8c740ac2941770c11614e55cf2bdbe6d`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-04T23:59:22Z`  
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

- Arquivos alterados neste escopo: **10**.
- Grafo base: **342 nós** e **513 relações**.
- Grafo atual: **387 nós** e **617 relações**.
- Delta Graphify: **45 new nodes, 104 new edges**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `.gitignore`
- **adicionado:** `.graphifyignore`
- **adicionado:** `AGENTS.md`
- **adicionado:** `docs/orelha/README.md`
- **modificado:** `README.md`
- **adicionado:** `tools/orelha/review_graphs.py`
- **adicionado:** `tools/orelha/setup.ps1`
- **adicionado:** `tools/orelha/setup.sh`
- **adicionado:** `tools/orelha/skills/orelha/SKILL.md`
- **adicionado:** `tools/orelha/vendor/SOURCES.md`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Graphify não extraiu símbolos de `apps/backend/start/routes.ts`. Confira o registro HTTP no diff e no código-fonte.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.
