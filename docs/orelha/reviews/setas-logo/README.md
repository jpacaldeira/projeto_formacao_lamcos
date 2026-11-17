# Review Graphify — setas-logo

**Base:** `03c5eecf774a55569f6b370aa87394c12eabb2a5`  
**Alvo:** `árvore de trabalho`  
**Gerado:** `2026-11-17T19:01:30Z`  
**Grafo-base:** `docs/orelha/reviews/restauracao-paineis/graph.json`  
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

- Arquivos alterados neste escopo: **3**.
- Grafo base: **1184 nós** e **2710 relações**.
- Grafo atual: **1185 nós** e **2711 relações**.
- Delta Graphify: **1 new node, 1 new edge**.
- Backend de linguagem desligado; a extração é estática e local.

## Arquivos

- **modificado:** `apps/web/public/orelha-simbolo.svg`
- **modificado:** `apps/web/src/app/restored-storefront.css`
- **adicionado:** `apps/web/tests/shelf-controls.spec.ts`

## Como ler este relatório

O `delta.json` compara nós e relações. Ele não marca mudanças apenas no corpo de uma função se os nós e as conexões permanecerem iguais; confira também `changes.diff`. O mapa é extraído do código e pode não inferir middleware, IoC ou chamadas dinâmicas do Adonis. O HTML do Graphify carrega bibliotecas de visualização por CDN, então sua parte interativa requer internet.

O escopo exclui `.env*`, `.obsidian/`, `.orelha/`, dependências, builds, armazenamento, relatórios anteriores e fontes vendorizadas. Nenhum arquivo foi alterado na aplicação para gerar esta revisão.

## Limitações verificadas

- Nenhuma limitação específica foi detectada além da natureza estática da extração.

O fluxo dinâmico do Adonis, em especial middleware e IoC, precisa ser confirmado no código. O call-flow usa títulos padrão em inglês; os nomes das áreas que o Orelha definiu para facilitar a navegação estão em português.


## Fechamento

[Diff final preparado para commit](changes-final.diff) inclui a condição correta do teste para setas desabilitadas e a documentação do símbolo. O diff inicial foi produzido durante a investigação. O grafo segue válido para os fluxos afetados: 1.185 nós/2.711 relações, extração estática.

Reprodução anterior: segundo carrossel e seguintes tinham o trilho transparente da prateleira anterior recebendo os cliques. O ajuste fica somente nos controles (z-index72), abaixo do header80 e acima da expansão71. Build/TypeScript passaram; 10 testes existentes passaram e os 2 cenários finais percorrem todas as prateleiras nos dois sentidos, em1440/390px (7,1s). Detector dos alvos visuais: [] em uma execução. Símbolo conferido ampliado e no header; resto da interface preservado.

A main remota recebeu primeiro a interface aprovada em03c5eec. O commit posterior desta correção é publicado apenas na codex/categories-crud, conforme pedido. Nenhum force push ou alteração em .env.example.
