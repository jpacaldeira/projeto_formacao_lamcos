# Orelha

O Orelha já está associado a este projeto pelo [`AGENTS.md`](../../AGENTS.md). Ao trabalhar na pasta do repositório, você não precisa escrever “Orelha” no pedido. As orientações locais combinam a skill Grilling enviada pelo usuário com Superpowers 7.0.2. Elas ajudam a esclarecer decisões, explicar a implementação e fechar etapas com uma revisão visual Graphify.

## Preparar o Graphify

O Graphify roda em Python, separado da API. Na primeira vez, o setup cria `.orelha/graphify-venv` e instala as dependências travadas pelo arquivo local `tools/orelha/vendor/graphify/uv.lock`. A instalação inicial precisa de internet. Os scripts não alteram `apps/backend/package.json` e não instalam skills globalmente.

Windows PowerShell, na raiz:

```powershell
./tools/orelha/setup.ps1
```

Bash ou Codespaces, na raiz:

```bash
bash tools/orelha/setup.sh
```

## Gerar uma revisão por etapa

Escolha o commit que marca o começo real da etapa e rode, na raiz:

```powershell
.\.orelha\graphify-venv\Scripts\python.exe tools\orelha\review_graphs.py categorias --base <commit-inicial>
```

Em Bash/Codespaces, use o Python do ambiente local:

```bash
.orelha/graphify-venv/bin/python tools/orelha/review_graphs.py categorias --base <commit-inicial>
```

Para comparar dois commits históricos, informe `--target <commit-final>`. Sem `--target`, a ferramenta compara a base com a árvore de trabalho atual, incluindo arquivos novos não ignorados. Os resultados ficam em `docs/orelha/reviews/<etapa>/`.

O relatório traz lista de arquivos e diff do Git, o delta estrutural produzido pela API `graph_diff` do Graphify, o mapa do grafo e o fluxo de chamadas. O diff do Git é necessário porque uma mudança interna de função pode preservar o mesmo grafo. `.env*`, `.obsidian/`, `.orelha/`, `node_modules`, builds, storage, fontes vendorizadas e relatórios anteriores ficam fora da análise.

## Estado inicial e arquivos

- A revisão retroativa de autores usa `8cec066` como início e `56839d3` como fim: [relatório de autores](reviews/autores/README.md).
- A configuração do próprio Orelha tem uma revisão separada: [relatório do harness](reviews/harness/README.md).
- A correção da migration de categorias tem [diagnóstico com evidências](reviews/correcao-migration-categorias/DIAGNOSTICO.md) e [revisão Git/Graphify](reviews/correcao-migration-categorias/review.html).
- A integração de livros tem [resultados de verificação](reviews/livros/VERIFICACAO.md) e [revisão Git/Graphify](reviews/livros/review.html).
- O painel do catálogo tem [resultados de verificação](reviews/painel/VERIFICACAO.md) e [revisão Git/Graphify](reviews/painel/review.html).
- Os uploads de livros têm [resultados de verificação](reviews/upload-livros/VERIFICACAO.md) e [revisão Git/Graphify](reviews/upload-livros/review.html).
- Pedidos/licenças/biblioteca têm [resultados de verificação](reviews/commerce/VERIFICACAO.md) e [revisão Git/Graphify](reviews/commerce/review.html).
- Progresso de leitura tem [resultados de verificação](reviews/progresso-leitura/VERIFICACAO.md) e [revisão Git/Graphify](reviews/progresso-leitura/review.html).
- Marcações e anotações têm [resultados de verificação](reviews/anotacoes/VERIFICACAO.md) e [revisão Git/Graphify](reviews/anotacoes/review.html).
- Avaliações têm [resultados de verificação](reviews/avaliacoes/VERIFICACAO.md) e [revisão Git/Graphify](reviews/avaliacoes/review.html).
- Interface do leitor tem [guia de uso](../12-interface-leitor.md), [verificação](reviews/interface-leitor/VERIFICACAO.md) e [revisão Git/Graphify](reviews/interface-leitor/review.html).
- Moderação e leitura têm [guia de uso](../13-moderacao-leitura.md), [verificação](reviews/moderacao-leitura/VERIFICACAO.md) e [revisão Git/Graphify](reviews/moderacao-leitura/review.html).
- Leitura com retomada tem [guia](../14-leitura-retomada.md), [verificação](reviews/leitura-retomada/VERIFICACAO.md) e [revisão Git/Graphify](reviews/leitura-retomada/review.html).
- A correção da tela cheia e o CSS do leitor têm [diagnóstico e verificação](reviews/correcao-tela-cheia-css-leitor/VERIFICACAO.md) e [revisão Git/Graphify](reviews/correcao-tela-cheia-css-leitor/review.html).
- O guia de cada relatório lista como abrir os HTML no PC ou no Codespaces e declara o que o Graphify não conseguiu inferir.
- As fontes, versões, licenças e hashes estão em [`tools/orelha/vendor/SOURCES.md`](../../tools/orelha/vendor/SOURCES.md).
- O Graphify não determina sozinho o fluxo dinâmico do Adonis. O grafo mostra relações extraídas de arquivos e símbolos; confirme rotas, middleware, serviço, banco e auditoria no código e no diff.
- O relatório de autores usa a extração real do Graphify. Ele não reconheceu símbolos em `apps/backend/start/routes.ts`; confira essa rota no diff/código.
- O call-flow usa títulos padrão em inglês; os nomes de áreas que o Orelha define para facilitar a navegação estão em português.
- O mapa HTML do Graphify carrega bibliotecas de visualização externas. A estrutura de arquivos e o diff do relatório continuam disponíveis localmente; a visualização interativa precisa de internet.
- Nesta entrega, o preview integrado do Codex bloqueou a abertura dos HTML por `file://`. Validei a geração e os links dos artefatos no disco; para inspecionar o grafo visualmente, abra `graph.html` ou `callflow.html` no navegador local, ou use o encaminhamento de porta indicado no README da revisão no Codespaces.

O Orelha registra conhecimento do projeto em português, explica escolhas e limitações e não inicia a feature seguinte ao encerrar uma etapa.

## Capturar o grafo-base de uma etapa

Quando a etapa começa com alterações locais preexistentes, capture o grafo antes de mudar o backend. O arquivo fica no diretório local ignorado `.orelha/`; o relatório final copia esse grafo como `base-graph.json`. `--scope` pode ser repetido e restringe a lista e o diff do Git.

PowerShell, na raiz do repositório:

```powershell
$env:GRAPHIFY_BACKEND = "none"
$env:GRAPHIFY_NO_AUTO_REFRESH = "1"
$env:GRAPHIFY_QUERY_LOG_DISABLE = "1"
$env:PYTHONHASHSEED = "0"
.\.orelha\graphify-venv\Scripts\python.exe -m graphify extract . --code-only --no-cluster --out .orelha\stages\categorias\base
.\.orelha\graphify-venv\Scripts\python.exe -m graphify cluster-only --graph .orelha\stages\categorias\base\graphify-out\graph.json --no-label --no-viz
.\.orelha\graphify-venv\Scripts\python.exe tools\orelha\review_graphs.py categorias --base 56839d3 --base-graph .orelha\stages\categorias\base\graphify-out\graph.json --scope apps/backend
```

Bash/Codespaces, na raiz do repositório:

```bash
export GRAPHIFY_BACKEND=none
export GRAPHIFY_NO_AUTO_REFRESH=1
export GRAPHIFY_QUERY_LOG_DISABLE=1
export PYTHONHASHSEED=0
.orelha/graphify-venv/bin/python -m graphify extract . --code-only --no-cluster --out .orelha/stages/categorias/base
.orelha/graphify-venv/bin/python -m graphify cluster-only --graph .orelha/stages/categorias/base/graphify-out/graph.json --no-label --no-viz
.orelha/graphify-venv/bin/python tools/orelha/review_graphs.py categorias --base 56839d3 --base-graph .orelha/stages/categorias/base/graphify-out/graph.json --scope apps/backend
```

